def _create_book(client, **overrides):
    payload = {
        "title": "Database System Concepts",
        "isbn": "978-0073523323",
        "publisher": "McGraw-Hill",
        "edition": "6th",
        "publication_year": 2010,
        "language": "English",
        "keywords": ["database", "relational"],
    }
    payload.update(overrides)
    response = client.post("/api/v1/books", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def test_create_book_with_multiple_authors(client):
    first = client.post("/api/v1/authors", json={"name": "Silberschatz"}).json()
    second = client.post("/api/v1/authors", json={"name": "Korth"}).json()
    subject = client.post("/api/v1/subjects", json={"name": "DBMS"}).json()

    book = _create_book(
        client,
        subject_id=subject["id"],
        author_ids=[second["id"], first["id"]],
    )

    # Author order follows the order in which ids were provided.
    assert [a["name"] for a in book["authors"]] == ["Korth", "Silberschatz"]
    assert book["subject"]["name"] == "DBMS"
    assert book["total_copies"] == 0
    assert book["available_copies"] == 0
    assert book["copies"] == []


def test_duplicate_isbn_is_rejected(client):
    _create_book(client)
    response = client.post("/api/v1/books", json={"title": "Another", "isbn": "978-0073523323"})

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "ISBN_ALREADY_EXISTS"


def test_invalid_publication_year_is_rejected(client):
    response = client.post("/api/v1/books", json={"title": "Old Book", "publication_year": 999})

    assert response.status_code == 422


def test_unknown_subject_is_rejected(client):
    response = client.post(
        "/api/v1/books",
        json={"title": "X", "subject_id": "00000000-0000-0000-0000-000000000000"},
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "SUBJECT_NOT_FOUND"


def test_search_matches_title_author_and_subject(client):
    author = client.post("/api/v1/authors", json={"name": "Elmasri"}).json()
    subject = client.post("/api/v1/subjects", json={"name": "Database Management"}).json()
    _create_book(
        client,
        title="Fundamentals of Database Systems",
        isbn="111",
        author_ids=[author["id"]],
        subject_id=subject["id"],
    )
    _create_book(client, title="Computer Networks", isbn="222")

    by_title = client.get("/api/v1/books", params={"q": "networks"}).json()
    assert by_title["total"] == 1
    assert by_title["items"][0]["title"] == "Computer Networks"

    by_author = client.get("/api/v1/books", params={"q": "elmasri"}).json()
    assert by_author["total"] == 1
    assert by_author["items"][0]["title"] == "Fundamentals of Database Systems"

    by_subject = client.get("/api/v1/books", params={"q": "database management"}).json()
    assert by_subject["total"] == 1


def test_pagination_and_sorting(client):
    for index in range(5):
        _create_book(client, title=f"Book {index}", isbn=f"isbn-{index}")

    page = client.get("/api/v1/books", params={"page": 2, "page_size": 2}).json()

    assert page["total"] == 5
    assert page["page"] == 2
    assert page["page_size"] == 2
    assert [book["title"] for book in page["items"]] == ["Book 2", "Book 3"]


def test_update_book_replaces_authors_and_fields(client):
    first = client.post("/api/v1/authors", json={"name": "A One"}).json()
    second = client.post("/api/v1/authors", json={"name": "B Two"}).json()
    book = _create_book(client, author_ids=[first["id"]])

    response = client.patch(
        f"/api/v1/books/{book['id']}",
        json={"title": "Updated Title", "author_ids": [second["id"]]},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Updated Title"
    assert [a["name"] for a in body["authors"]] == ["B Two"]


def test_delete_book_with_copies_conflicts(client, location_chain):
    book = _create_book(client)
    copy = client.post(
        f"/api/v1/books/{book['id']}/copies",
        json={"accession_number": "ACC-1", "shelf_id": location_chain["shelf"]["id"]},
    )
    assert copy.status_code == 201, copy.text

    response = client.delete(f"/api/v1/books/{book['id']}")

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "BOOK_HAS_COPIES"

    assert client.delete(f"/api/v1/copies/{copy.json()['id']}").status_code == 204
    assert client.delete(f"/api/v1/books/{book['id']}").status_code == 204


def test_unknown_book_returns_404(client):
    response = client.get("/api/v1/books/00000000-0000-0000-0000-000000000000")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "BOOK_NOT_FOUND"


def test_import_books_from_csv(client):
    client.post("/api/v1/authors", json={"name": "Silberschatz"})
    client.post("/api/v1/subjects", json={"name": "DBMS"})
    csv_content = (
        "title,isbn,authors,subject,publication_year,keywords\n"
        "Database System Concepts,978-1,Silberschatz,DBMS,2010,relational;sql\n"
        "Imported Book,978-2,Silberschatz,,not-a-year,testing\n"
        ",978-3,,,,\n"
        "Unknown Subject Book,978-4,,Missing Subject,,\n"
    )

    response = client.post(
        "/api/v1/books/import",
        files={"file": ("books.csv", csv_content.encode(), "text/csv")},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["created"] == 1
    assert body["total_rows"] == 4
    assert [failure["row"] for failure in body["failed"]] == [3, 4, 5]

    imported = client.get(
        "/api/v1/books", params={"q": "Database System Concepts"}
    ).json()
    assert imported["total"] == 1
    assert imported["items"][0]["authors"][0]["name"] == "Silberschatz"


def test_import_requires_title_column(client):
    response = client.post(
        "/api/v1/books/import",
        files={"file": ("books.csv", b"author,isbn\nX,1\n", "text/csv")},
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "BOOK_IMPORT_INVALID_HEADER"
