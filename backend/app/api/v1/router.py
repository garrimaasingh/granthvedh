from fastapi import APIRouter

from app.api.v1.endpoints import authors, books, copies, health, libraries, locations, subjects

api_router = APIRouter()

api_router.include_router(health.router, tags=["health"])
api_router.include_router(books.router, prefix="/books", tags=["books"])
api_router.include_router(copies.router, prefix="/copies", tags=["copies"])
api_router.include_router(authors.router, prefix="/authors", tags=["authors"])
api_router.include_router(subjects.router, prefix="/subjects", tags=["subjects"])
api_router.include_router(libraries.router, prefix="/libraries", tags=["libraries"])
api_router.include_router(locations.router, tags=["locations"])
