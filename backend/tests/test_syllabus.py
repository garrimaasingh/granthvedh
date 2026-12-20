import pymupdf
import pytest

from app.core.config import get_settings
from app.models.syllabus import SyllabusDocument, SyllabusDocumentStatus
from app.services.syllabus_extraction import extract_document


@pytest.fixture(autouse=True)
def isolated_syllabus_storage(tmp_path, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "syllabus_storage_dir", tmp_path / "syllabus")
    monkeypatch.setattr(settings, "processed_data_dir", tmp_path / "processed")


def _make_pdf(text: str = "Unit I\nIntroduction to Operating Systems. Process management, scheduling.") -> bytes:
    document = pymupdf.open()
    page = document.new_page()
    page.insert_text((72, 72), text)
    data = document.tobytes()
    document.close()
    return data


def _create_semester(client) -> str:
    university = client.post(
        "/api/v1/universities", json={"name": "RGPV", "code": "RGPV"}
    ).json()
    program = client.post(
        f"/api/v1/universities/{university['id']}/programs",
        json={"name": "B.Tech", "code": "BTECH"},
    ).json()
    branch = client.post(
        f"/api/v1/programs/{program['id']}/branches",
        json={"name": "IT", "code": "IT"},
    ).json()
    semester = client.post(
        f"/api/v1/branches/{branch['id']}/semesters", json={"number": 5}
    ).json()
    return semester["id"]


def _upload(client, semester_id: str, content: bytes, filename: str = "syllabus.pdf"):
    return client.post(
        "/api/v1/syllabus-documents",
        data={"semester_id": semester_id, "title": "RGPV IT Sem 5"},
        files={"file": (filename, content, "application/pdf")},
    )


def test_upload_download_and_delete_syllabus(client):
    semester_id = _create_semester(client)
    response = _upload(client, semester_id, _make_pdf())

    assert response.status_code == 201, response.text
    document = response.json()
    assert document["status"] == "uploaded"
    assert document["page_count"] is None

    download = client.get(f"/api/v1/syllabus-documents/{document['id']}/file")
    assert download.status_code == 200
    assert download.content.startswith(b"%PDF-")

    listing = client.get("/api/v1/syllabus-documents", params={"semester_id": semester_id})
    assert [item["id"] for item in listing.json()] == [document["id"]]

    assert client.delete(f"/api/v1/syllabus-documents/{document['id']}").status_code == 204
    assert client.get(f"/api/v1/syllabus-documents/{document['id']}").status_code == 404


def test_duplicate_upload_is_rejected(client):
    semester_id = _create_semester(client)
    content = _make_pdf()
    assert _upload(client, semester_id, content).status_code == 201

    duplicate = _upload(client, semester_id, content)

    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "SYLLABUS_DOCUMENT_EXISTS"


def test_non_pdf_upload_is_rejected(client):
    semester_id = _create_semester(client)

    response = _upload(client, semester_id, b"not a pdf", "notes.pdf")

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "SYLLABUS_FILE_INVALID"


def test_unknown_semester_is_rejected(client):
    response = _upload(client, "00000000-0000-0000-0000-000000000000", _make_pdf())

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "SEMESTER_NOT_FOUND"


def test_extraction_produces_page_artifact(client, db_session):
    semester_id = _create_semester(client)
    payload = _upload(client, semester_id, _make_pdf()).json()
    document = db_session.get(SyllabusDocument, payload["id"])
    assert document is not None

    extract_document(db_session, document)

    assert document.status is SyllabusDocumentStatus.READY_FOR_REVIEW
    assert document.page_count == 1
    assert document.extraction_method == "text"
    artifact = get_settings().processed_data_dir / "syllabus" / f"{document.id}.json"
    assert artifact.exists()


def test_process_endpoint_queues_the_worker(client, monkeypatch):
    semester_id = _create_semester(client)
    payload = _upload(client, semester_id, _make_pdf()).json()
    called: list[str] = []
    monkeypatch.setattr(
        "app.api.v1.endpoints.syllabus.run_extraction_job",
        lambda document_id: called.append(str(document_id)),
    )

    response = client.post(f"/api/v1/syllabus-documents/{payload['id']}/process")

    assert response.status_code == 202
    assert called == [payload["id"]]


def _make_structured_pdf() -> bytes:
    lines = [
        "IT501 - Operating System",
        "Unit I",
        "Introduction to Operating Systems, Types of operating systems",
        "Unit II",
        "CPU scheduling, Deadlocks",
        "References:",
        "1. Silberschatz, Operating System, Wiley",
    ]
    document = pymupdf.open()
    page = document.new_page()
    y = 72
    for line in lines:
        page.insert_text((72, y), line, fontsize=10)
        y += 16
    data = document.tobytes()
    document.close()
    return data


def test_parse_document_builds_sections_units_and_topics(client, db_session):
    semester_id = _create_semester(client)
    payload = _upload(client, semester_id, _make_structured_pdf()).json()
    document = db_session.get(SyllabusDocument, payload["id"])
    assert document is not None
    extract_document(db_session, document)

    response = client.post(f"/api/v1/syllabus-documents/{payload['id']}/parse")

    assert response.status_code == 200, response.text
    sections = response.json()
    assert len(sections) == 1
    assert sections[0]["title"] == "IT-501 · Operating System"
    assert [unit["number"] for unit in sections[0]["units"]] == [1, 2]
    assert "Introduction to Operating Systems" in [
        topic["name"] for topic in sections[0]["units"][0]["topics"]
    ]

    listing = client.get(f"/api/v1/syllabus-documents/{payload['id']}/sections")
    assert listing.status_code == 200
    assert len(listing.json()) == 1


def test_review_verify_and_lock_section(client, db_session):
    semester_id = _create_semester(client)
    payload = _upload(client, semester_id, _make_structured_pdf()).json()
    document = db_session.get(SyllabusDocument, payload["id"])
    assert document is not None
    extract_document(db_session, document)
    section = client.post(f"/api/v1/syllabus-documents/{payload['id']}/parse").json()[0]
    subject = client.post("/api/v1/subjects", json={"name": "Operating Systems"}).json()

    blocked = client.post(f"/api/v1/syllabus-sections/{section['id']}/verify")
    assert blocked.status_code == 422
    assert blocked.json()["error"]["code"] == "SYLLABUS_SECTION_SUBJECT_REQUIRED"

    assigned = client.patch(
        f"/api/v1/syllabus-sections/{section['id']}", json={"subject_id": subject["id"]}
    )
    assert assigned.status_code == 200
    assert assigned.json()["subject_id"] == subject["id"]

    unit_id = section["units"][0]["id"]
    topic = client.post(f"/api/v1/syllabus-units/{unit_id}/topics", json={"name": "Kernel"})
    assert topic.status_code == 201

    verified = client.post(f"/api/v1/syllabus-sections/{section['id']}/verify")
    assert verified.status_code == 200
    assert verified.json()["status"] == "verified"

    read_only = client.post(f"/api/v1/syllabus-units/{unit_id}/topics", json={"name": "Blocked"})
    assert read_only.status_code == 409
    assert read_only.json()["error"]["code"] == "SYLLABUS_SECTION_VERIFIED"

    reparse = client.post(f"/api/v1/syllabus-documents/{payload['id']}/parse")
    assert reparse.status_code == 409
    assert reparse.json()["error"]["code"] == "SYLLABUS_SECTIONS_VERIFIED"

    public = client.get("/api/v1/syllabus-sections", params={"semester_id": semester_id})
    assert public.status_code == 200
    assert [item["id"] for item in public.json()] == [section["id"]]
