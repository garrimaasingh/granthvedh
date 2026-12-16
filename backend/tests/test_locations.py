def test_location_hierarchy_crud(client):
    library = client.post("/api/v1/libraries", json={"name": "Central Library"}).json()
    floor = client.post(
        f"/api/v1/libraries/{library['id']}/floors", json={"name": "Ground", "level": 0}
    ).json()
    section = client.post(
        f"/api/v1/floors/{floor['id']}/sections", json={"name": "Reference"}
    ).json()
    rack = client.post(f"/api/v1/sections/{section['id']}/racks", json={"code": "A1"}).json()
    shelf = client.post(f"/api/v1/racks/{rack['id']}/shelves", json={"code": "1"}).json()

    assert [f["id"] for f in client.get(f"/api/v1/libraries/{library['id']}/floors").json()] == [
        floor["id"]
    ]
    assert [s["id"] for s in client.get(f"/api/v1/floors/{floor['id']}/sections").json()] == [
        section["id"]
    ]
    assert [r["id"] for r in client.get(f"/api/v1/sections/{section['id']}/racks").json()] == [
        rack["id"]
    ]
    assert [s["id"] for s in client.get(f"/api/v1/racks/{rack['id']}/shelves").json()] == [
        shelf["id"]
    ]

    updated = client.patch(f"/api/v1/shelves/{shelf['id']}", json={"capacity": 25})
    assert updated.status_code == 200
    assert updated.json()["capacity"] == 25


def test_duplicate_floor_level_in_same_library_is_rejected(client):
    library = client.post("/api/v1/libraries", json={"name": "Central Library"}).json()
    first = client.post(
        f"/api/v1/libraries/{library['id']}/floors", json={"name": "First", "level": 1}
    )
    assert first.status_code == 201

    duplicate = client.post(
        f"/api/v1/libraries/{library['id']}/floors", json={"name": "Another First", "level": 1}
    )

    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "FLOOR_LEVEL_EXISTS"


def test_shelf_holding_a_copy_cannot_be_deleted(client, location_chain):
    book = client.post("/api/v1/books", json={"title": "Some Book"}).json()
    client.post(
        f"/api/v1/books/{book['id']}/copies",
        json={"accession_number": "ACC-1", "shelf_id": location_chain["shelf"]["id"]},
    )

    response = client.delete(f"/api/v1/shelves/{location_chain['shelf']['id']}")

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "SHELF_IN_USE"


def test_library_holding_a_copy_cannot_be_deleted(client, location_chain):
    book = client.post("/api/v1/books", json={"title": "Some Book"}).json()
    client.post(
        f"/api/v1/books/{book['id']}/copies",
        json={"accession_number": "ACC-1", "shelf_id": location_chain["shelf"]["id"]},
    )

    response = client.delete(f"/api/v1/libraries/{location_chain['library']['id']}")

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "LIBRARY_IN_USE"


def test_empty_library_is_deleted_with_children(client):
    library = client.post("/api/v1/libraries", json={"name": "Old Wing"}).json()
    floor = client.post(
        f"/api/v1/libraries/{library['id']}/floors", json={"name": "Floor", "level": 0}
    ).json()

    assert client.delete(f"/api/v1/libraries/{library['id']}").status_code == 204
    assert client.get(f"/api/v1/floors/{floor['id']}").status_code == 404


def test_unknown_library_returns_404(client):
    response = client.get("/api/v1/libraries/00000000-0000-0000-0000-000000000000")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "LIBRARY_NOT_FOUND"
