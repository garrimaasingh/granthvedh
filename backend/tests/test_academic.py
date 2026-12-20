def _create_chain(client):
    university = client.post(
        "/api/v1/universities", json={"name": "RGPV", "code": "RGPV"}
    ).json()
    program = client.post(
        f"/api/v1/universities/{university['id']}/programs",
        json={"name": "B.Tech", "code": "BTECH"},
    ).json()
    branch = client.post(
        f"/api/v1/programs/{program['id']}/branches",
        json={"name": "Information Technology", "code": "IT"},
    ).json()
    semester = client.post(
        f"/api/v1/branches/{branch['id']}/semesters",
        json={"number": 5, "name": "V Semester"},
    ).json()
    return university, program, branch, semester


def test_academic_hierarchy_crud(client):
    university, program, branch, semester = _create_chain(client)

    assert [p["id"] for p in client.get(f"/api/v1/universities/{university['id']}/programs").json()] == [
        program["id"]
    ]
    assert [b["id"] for b in client.get(f"/api/v1/programs/{program['id']}/branches").json()] == [
        branch["id"]
    ]
    assert [s["id"] for s in client.get(f"/api/v1/branches/{branch['id']}/semesters").json()] == [
        semester["id"]
    ]

    updated = client.patch(f"/api/v1/semesters/{semester['id']}", json={"name": "Semester V"})
    assert updated.status_code == 200
    assert updated.json()["name"] == "Semester V"


def test_duplicate_academic_codes_and_semesters_are_rejected(client):
    university, program, branch, _ = _create_chain(client)

    duplicate_university = client.post(
        "/api/v1/universities", json={"name": "Another", "code": "RGPV"}
    )
    assert duplicate_university.status_code == 409
    assert duplicate_university.json()["error"]["code"] == "UNIVERSITY_CODE_EXISTS"

    duplicate_program = client.post(
        f"/api/v1/universities/{university['id']}/programs",
        json={"name": "Another", "code": "BTECH"},
    )
    assert duplicate_program.status_code == 409

    duplicate_branch = client.post(
        f"/api/v1/programs/{program['id']}/branches",
        json={"name": "Another", "code": "IT"},
    )
    assert duplicate_branch.status_code == 409

    duplicate_semester = client.post(
        f"/api/v1/branches/{branch['id']}/semesters", json={"number": 5}
    )
    assert duplicate_semester.status_code == 409
    assert duplicate_semester.json()["error"]["code"] == "SEMESTER_NUMBER_EXISTS"


def test_semester_number_is_validated(client):
    _, _, branch, _ = _create_chain(client)

    response = client.post(f"/api/v1/branches/{branch['id']}/semesters", json={"number": 13})

    assert response.status_code == 422


def test_deleting_university_cascades_to_children(client):
    university, program, _, _ = _create_chain(client)

    assert client.delete(f"/api/v1/universities/{university['id']}").status_code == 204
    assert client.get(f"/api/v1/programs/{program['id']}").status_code == 404


def test_unknown_university_returns_404(client):
    response = client.get("/api/v1/universities/00000000-0000-0000-0000-000000000000")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "UNIVERSITY_NOT_FOUND"
