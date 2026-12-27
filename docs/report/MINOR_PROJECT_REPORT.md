# GRANTHवेध: AI-POWERED INTELLIGENT BOOK RECOMMENDATION AND LOCALIZATION SYSTEM

## Minor Project Report

Submitted in partial fulfilment of the requirements for the award of the degree of

## BACHELOR OF TECHNOLOGY

IN

## INFORMATION TECHNOLOGY

Session: Jul-Dec 2026

Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal (M.P.)

Indore Institute of Science & Technology, Indore

Pithampur Road, Opposite IIM, Rau, Indore 453331, M.P.

Approved by AICTE, New Delhi, affiliated to RGPV, Bhopal, Recognized by UGC under Section 2(f)

# DECLARATION

We hereby declare that the work presented in this report entitled "Granthवेध: AI-Powered Intelligent Book Recommendation and Localization System" is an authentic record of work carried out by us for the award of the degree of Bachelor of Technology in Information Technology. The matter embodied in this report has not been submitted for the award of any other degree.

# CERTIFICATE

This is to certify that the project entitled "Granthवेध: AI-Powered Intelligent Book Recommendation and Localization System" submitted to RGPV, Bhopal (M.P.) in the Department of Information Technology has been carried out by the undersigned students in partial fulfilment of the requirements for the award of the degree of Bachelor of Technology during the academic session Jul-Dec 2026.

## ABSTRACT

University students depend on many textbooks, reference books and digital resources to complete a syllabus, yet conventional library catalogues only answer whether a book is available - not whether it is suitable for what the student needs to learn. Granthवेध is an academic resource discovery system that combines a structured library catalogue, syllabus intelligence, explainable recommendations, evidence-grounded question answering and physical book localization. This report presents the design, implementation, testing and current results of the project. The complete backend, the librarian administration interface, the student-facing catalogue, syllabus processing and an Android application are implemented. AI-assisted content retrieval, recommendation scoring and the 3D library view are being developed in subsequent phases. No claim about improved learning outcomes is made, as no formal learning study has been conducted.

# ACKNOWLEDGEMENT

We express our heartfelt gratitude to everyone who supported us throughout this minor project. We thank the Head of the Department for encouragement and facilities, our Project Coordinator for continuous support and feedback, and our Project Guide for expert guidance throughout the work.

# LIST OF ABBREVIATIONS

API - Application Programming Interface

APK - Android Application Package

CRUD - Create, Read, Update, Delete

DBMS - Database Management System

FAISS - Facebook AI Similarity Search

FK - Foreign Key

HTTP / HTTPS - HyperText Transfer Protocol / Secure

JSON - JavaScript Object Notation

LLM - Large Language Model

OCR - Optical Character Recognition

ORM - Object-Relational Mapping

PDF - Portable Document Format

RAG - Retrieval-Augmented Generation

REST - Representational State Transfer

SQL - Structured Query Language

UI / UX - User Interface / User Experience

# INDEX

CHAPTER 1 INTRODUCTION

1.1 Background

1.2 Problem Statement

1.3 Objectives

1.4 Scope of the Project

CHAPTER 2 LITERATURE REVIEW

CHAPTER 3 METHODOLOGY

3.1 Development Approach

3.2 Technology Stack

CHAPTER 4 SYSTEM DESIGN

4.1 System Architecture

4.2 Database Design

4.3 Module Description

CHAPTER 5 IMPLEMENTATION

5.1 Backend Implementation

5.2 Frontend Implementation

5.3 Syllabus Intelligence

5.4 Android Application

CHAPTER 6 TESTING AND RESULTS

6.1 Testing Strategy

6.2 Results

CHAPTER 7 CONCLUSION AND FUTURE WORK

REFERENCES

# CHAPTER 1

## INTRODUCTION

### 1.1 Background

Academic libraries hold large collections, but catalogue systems are mostly built for inventory management: they record titles, authors, editions and availability. Students, however, arrive with a syllabus and a learning problem. They must decide which book covers the prescribed topics, which explanation suits their level, where the book is physically located and what to use when it is unavailable. Granthवेध addresses this discovery problem as an intelligent layer on top of an existing library catalogue.

### 1.2 Problem Statement

Students cannot easily determine which available book adequately covers their university syllabus. Mapping syllabus topics to book contents is manual, physical books are hard to locate inside the library, and conventional search does not combine academic relevance, learning suitability, content-level retrieval and physical accessibility in one student-oriented workflow.

### 1.3 Objectives

To build a structured catalogue of books and their individual physical copies with reliable location data; to convert syllabus documents into verified structured units and topics; to index authorized book content and map it to syllabus topics; to recommend resources with an explicit, explainable scoring model; to answer academic questions with evidence-grounded retrieval; and to help students locate the physical or authorized digital resource.

### 1.4 Scope of the Project

The implemented scope includes the catalogue, library localization, academic structure, syllabus upload, extraction, parsing, review and verification, the librarian administration interface and an Android application. Content indexing, the recommendation engine, the RAG assistant and the 3D library visualization belong to later phases and are described as future work.

# CHAPTER 2

## LITERATURE REVIEW

Existing systems address parts of the problem. Library management systems (such as Koha) manage holdings, circulation and catalogue records but provide only metadata search. Digital libraries and repositories provide access to documents but do not map them to a specific university syllabus. Semantic search over vector embeddings improves retrieval of conceptually related content, and Retrieval-Augmented Generation grounds language-model answers in retrieved passages. Indoor navigation systems help locate items in large buildings.

The gap is integration: none of these alone combines syllabus awareness, content-level coverage, explainable recommendation, grounded assistance and physical localization for a student. Granthवेध is therefore not claimed to invent these individual technologies; it integrates them into one student-oriented workflow and evaluates that integration. Detailed references with proper citations will be added before final submission.

# CHAPTER 3

## METHODOLOGY

### 3.1 Development Approach

The project follows incremental, phase-wise development with verification at each step: requirements and architecture, database design, backend services, frontend integration, automated tests, documentation, then the mobile packaging. Each phase is tested before the next begins, and features are never claimed before they are implemented and tested.

### 3.2 Technology Stack

Frontend: React 19, TypeScript, Vite, Tailwind CSS. Backend: Python, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic. Database: PostgreSQL 19. Document processing: PyMuPDF. Mobile: Capacitor (Android WebView container, one shared codebase). Planned AI layer: Sentence Transformers, FAISS and Ollama for local inference. Testing: Pytest with HTTPX for the backend, Vitest with React Testing Library for the frontend.

# CHAPTER 4

## SYSTEM DESIGN

### 4.1 System Architecture

The system follows a modular client-server architecture. The React application communicates with a FastAPI backend, which is the only component with database access. The backend is layered into API routers, services (business rules and transactions), repositories (data access) and ORM models, with Pydantic schemas as the API contract. PostgreSQL is the source of truth; a vector index for semantic retrieval will later complement - never replace - it. Recommendation scoring is deliberately separate from any language model, and the LLM only explains results or answers content questions with citations.

### 4.2 Database Design

The database is normalized and relational. Catalogue tables: subjects, authors, books and book_authors (ordered many-to-many). Library tables: libraries, floors, sections, racks, shelves and book_copies. Book metadata and physical copies are separate entities, so one title can have many copies in different places. Availability is derived from copy statuses and never stored redundantly. A database CHECK constraint enforces that a copy can only be marked available when a shelf is assigned. Academic tables: universities, programs, branches and semesters. Syllabus tables: syllabus_documents, syllabus_sections (one subject's part of an uploaded PDF), syllabus_units and syllabus_topics. Five Alembic migrations version the schema.

### 4.3 Module Description

The intelligent catalogue maintains books, authors, subjects and copies. The syllabus module stores uploaded PDFs, extracts text page by page and parses subject sections, units and topics for human verification. The localization module resolves each copy to its library, section, rack and shelf and drives the library map. The administration module exposes all management operations through the UI. The student catalogue provides search by title, author and ISBN with availability and location display.

# CHAPTER 5

## IMPLEMENTATION

### 5.1 Backend Implementation

The FastAPI backend exposes REST endpoints for books, copies, authors, subjects, libraries and the location hierarchy, the academic structure and syllabus documents with their sections, units and topics. Uploads are validated (PDF signature, size limit), deduplicated by SHA-256 checksum and stored on disk with metadata in PostgreSQL. Extraction runs in a background worker and preserves page-level metadata. Domain errors use a consistent JSON envelope and database conflicts are translated into clear 409 responses without leaking SQL details.

### 5.2 Frontend Implementation

The React application contains a student-facing catalogue (search, subject and availability filters, pagination, book detail with copy status and full location path), a verified-syllabus viewer, a schematic library map, and a librarian workspace for managing books, copies, authors, subjects, locations, academic structure, syllabus review and CSV import. Every write is submitted through the FastAPI APIs into PostgreSQL; no hardcoded or mock data is used in the final implementation. Typed API contracts, loading skeletons, empty states and typed error states are implemented throughout.

### 5.3 Syllabus Intelligence

Syllabus PDFs are extracted with PyMuPDF, keeping page numbers. A heuristic parser detects subject headings, unit headings in roman or decimal form and splits topics while preserving parenthesized lists; it stops at references and course outcomes. Parsed sections are drafts until a librarian assigns the correct subject, corrects units and topics, and verifies the section; verified sections become read-only. On the sample RGPV Information Technology V-Semester syllabus, the parser detected 9 subject sections of 5 units each.

### 5.4 Android Application

The same React application is packaged for Android with Capacitor, producing a single shared codebase for web and mobile. The application bundles the production assets (it does not depend on the development server), includes branded icons and splash screens for all densities, supports runtime configuration of the API server address (LAN development or HTTPS production), allows cleartext HTTP only for local development, and handles safe-area insets and keyboard resizing.

# CHAPTER 6

## TESTING AND RESULTS

### 6.1 Testing Strategy

Backend tests run against a dedicated PostgreSQL test database and validate the Alembic migrations themselves before each session; the suite refuses to run against a database whose name does not look like a test database. Frontend tests cover API error normalization, catalogue and detail states, admin workflows and search behaviour; an opt-in integration suite exercises the frontend service layer against the live backend. The Android build is compiled with Gradle and installed on a physical device.

### 6.2 Results

At the time of this report: 45 backend tests pass, covering CRUD, validation, conflicts, availability aggregation, location resolution and the syllabus review workflow. 34 frontend tests pass, with 3 additional live integration tests. The production frontend build succeeds. Five database migrations are applied to PostgreSQL. The debug Android APK builds successfully and runs on a physical Android device. Syllabus extraction and parsing were validated on the sample RGPV syllabus. The system currently requires the backend server to be reachable; offline caching is planned.

# CHAPTER 7

## CONCLUSION AND FUTURE WORK

Granthवेध demonstrates a syllabus-aware academic discovery layer over a conventional library catalogue. The current implementation establishes the complete data foundation, the administration workflow, verified syllabus structuring and a shared web/Android interface. Future work includes content indexing with sentence embeddings and FAISS, hybrid retrieval, the explainable recommendation engine, the evidence-grounded RAG assistant with citation validation, authorized digital resource discovery, notifications, the 3D library visualization, authentication and role-based access, and a formal evaluation with students and librarians.

# REFERENCES

References with proper citations will be added before final submission.
