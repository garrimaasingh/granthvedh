def test_author_crud(client):
    created = client.post("/api/v1/authors", json={"name": "Elmasri", "bio": "Author"})
    assert created.status_code == 201
    author = created.json()
    assert author["name"] == "Elmasri"

    listing = client.get("/api/v1/authors")
    assert listing.status_code == 200
    assert [a["id"] for a in listing.json()] == [author["id"]]

    fetched = client.get(f"/api/v1/authors/{author['id']}")
    assert fetched.status_code == 200

    updated = client.patch(f"/api/v1/authors/{author['id']}", json={"name": "Ramez Elmasri"})
    assert updated.status_code == 200
    assert updated.json()["name"] == "Ramez Elmasri"

    deleted = client.delete(f"/api/v1/authors/{author['id']}")
    assert deleted.status_code == 204

    assert client.get(f"/api/v1/authors/{author['id']}").status_code == 404


def test_duplicate_author_name_is_rejected(client):
    client.post("/api/v1/authors", json={"name": "Navathe"})
    response = client.post("/api/v1/authors", json={"name": "Navathe"})

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "AUTHOR_NAME_EXISTS"


def test_author_linked_to_book_cannot_be_deleted(client):
    author = client.post("/api/v1/authors", json={"name": "Korth"}).json()
    client.post("/api/v1/books", json={"title": "Database Concepts", "author_ids": [author["id"]]})

    response = client.delete(f"/api/v1/authors/{author['id']}")

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "AUTHOR_IN_USE"


def test_subject_crud_and_detach_on_delete(client):
    created = client.post("/api/v1/subjects", json={"name": "Operating Systems", "code": "OS"})
    assert created.status_code == 201
    subject = created.json()

    duplicate = client.post("/api/v1/subjects", json={"name": "Operating Systems"})
    assert duplicate.status_code == 409

    book = client.post(
        "/api/v1/books",
        json={"title": "Modern Operating Systems", "subject_id": subject["id"]},
    ).json()
    assert book["subject"]["id"] == subject["id"]

    deleted = client.delete(f"/api/v1/subjects/{subject['id']}")
    assert deleted.status_code == 204

    # Deleting a subject must not delete the book; it only detaches it.
    fetched = client.get(f"/api/v1/books/{book['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["subject"] is None
