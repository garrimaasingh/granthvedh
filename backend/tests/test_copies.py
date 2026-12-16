def _create_book(client):
    response = client.post("/api/v1/books", json={"title": "Database System Concepts"})
    assert response.status_code == 201
    return response.json()


def test_copy_can_be_registered_without_shelf_while_processing(client):
    book = _create_book(client)

    response = client.post(
        f"/api/v1/books/{book['id']}/copies",
        json={"accession_number": "ACC-100"},
    )

    assert response.status_code == 201, response.text
    copy = response.json()
    assert copy["status"] == "processing"
    assert copy["shelf_id"] is None
    assert copy["location"] is None


def test_copy_cannot_be_available_without_shelf(client):
    book = _create_book(client)

    response = client.post(
        f"/api/v1/books/{book['id']}/copies",
        json={"accession_number": "ACC-101", "status": "available"},
    )

    assert response.status_code == 422


def test_copy_with_shelf_exposes_full_location(client, location_chain):
    book = _create_book(client)
    shelf = location_chain["shelf"]

    response = client.post(
        f"/api/v1/books/{book['id']}/copies",
        json={"accession_number": "ACC-102", "shelf_id": shelf["id"], "status": "available"},
    )

    assert response.status_code == 201, response.text
    location = response.json()["location"]
    assert location["library"] == "Central Library"
    assert location["floor"] == "First Floor"
    assert location["section"] == "Computer Science"
    assert location["rack"] == "B4"
    assert location["shelf"] == "3"
    assert location["shelf_id"] == shelf["id"]


def test_status_cannot_become_available_before_shelf_is_assigned(client, location_chain):
    book = _create_book(client)
    copy = client.post(
        f"/api/v1/books/{book['id']}/copies", json={"accession_number": "ACC-103"}
    ).json()

    blocked = client.patch(f"/api/v1/copies/{copy['id']}", json={"status": "available"})
    assert blocked.status_code == 422
    assert blocked.json()["error"]["code"] == "SHELF_REQUIRED_FOR_AVAILABLE"

    shelved = client.patch(
        f"/api/v1/copies/{copy['id']}", json={"shelf_id": location_chain["shelf"]["id"]}
    )
    assert shelved.status_code == 200

    available = client.patch(f"/api/v1/copies/{copy['id']}", json={"status": "available"})
    assert available.status_code == 200
    assert available.json()["status"] == "available"


def test_availability_counts_and_filter(client, location_chain):
    shelf_id = location_chain["shelf"]["id"]
    available_book = _create_book(client)
    client.post(
        f"/api/v1/books/{available_book['id']}/copies",
        json={"accession_number": "ACC-200", "shelf_id": shelf_id, "status": "available"},
    )
    client.post(
        f"/api/v1/books/{available_book['id']}/copies",
        json={"accession_number": "ACC-201", "shelf_id": shelf_id, "status": "issued"},
    )
    issued_only_book = _create_book(client)
    client.post(
        f"/api/v1/books/{issued_only_book['id']}/copies",
        json={"accession_number": "ACC-202", "shelf_id": shelf_id, "status": "issued"},
    )

    detail = client.get(f"/api/v1/books/{available_book['id']}").json()
    assert detail["total_copies"] == 2
    assert detail["available_copies"] == 1

    filtered = client.get("/api/v1/books", params={"available_only": True}).json()
    assert [book["id"] for book in filtered["items"]] == [available_book["id"]]


def test_duplicate_accession_number_is_rejected(client):
    book = _create_book(client)
    client.post(f"/api/v1/books/{book['id']}/copies", json={"accession_number": "ACC-300"})

    response = client.post(
        f"/api/v1/books/{book['id']}/copies", json={"accession_number": "ACC-300"}
    )

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "ACCESSION_NUMBER_EXISTS"
