# GRANTHवेध: AI-POWERED INTELLIGENT BOOK RECOMMENDATION AND LOCALIZATION SYSTEM

## A Minor Project Report

Submitted in partial fulfilment of the requirements for the award of the degree of

## BACHELOR OF TECHNOLOGY

in

## INFORMATION TECHNOLOGY

Session: July – December 2026

Submitted by

[Student Name 1] – [Enrollment No.]

[Student Name 2] – [Enrollment No.]

[Student Name 3] – [Enrollment No.]

[Student Name 4] – [Enrollment No.]

Under the guidance of

[Project Guide Name], [Designation]

Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal (M.P.)

Indore Institute of Science & Technology, Indore

Pithampur Road, Opposite IIM, Rau, Indore 453331, M.P.

Approved by AICTE, New Delhi; affiliated to RGPV, Bhopal; recognized by UGC under Section 2(f)

# CERTIFICATE

This is to certify that the project entitled "Granthवेध: AI-Powered Intelligent Book Recommendation and Localization System" submitted to Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal (M.P.) in the Department of Information Technology has been carried out by the students named below in partial fulfilment of the requirements for the award of the degree of Bachelor of Technology during the academic session July – December 2026.

The work has been examined and is found to be satisfactory in scope and quality for a minor project submission.

[Student Name 1] – [Enrollment No.]

[Student Name 2] – [Enrollment No.]

[Student Name 3] – [Enrollment No.]

[Student Name 4] – [Enrollment No.]

Project Guide: ______________________

Head of the Department: ______________________

Principal: ______________________

# DECLARATION

We hereby declare that the work presented in this report entitled "Granthवेध: AI-Powered Intelligent Book Recommendation and Localization System" is an authentic record of work carried out by us. The matter embodied in this report has not been submitted by us for the award of any other degree or diploma at this or any other institution.

We further declare that the report is based on the actual implementation in our project repository, and that functionality not yet implemented is explicitly identified as planned or future work rather than claimed as complete.

Place: Indore

Date: ______________

Signatures: [Student Name 1], [Student Name 2], [Student Name 3], [Student Name 4]

# ACKNOWLEDGEMENT

We take this opportunity to express our sincere gratitude to everyone who supported us throughout this minor project.

We thank the Head of the Department for encouragement and for providing the facilities needed to carry out the work. We are grateful to our Project Coordinator for continuous support, timely advice and valuable feedback, and to our Project Guide for expert guidance and constructive suggestions at every stage of design and implementation.

We also thank the library staff whose domain requirements shaped the system, and our classmates and families for their constant encouragement.

# ABSTRACT

University students depend on many textbooks, reference books and digital resources to cover a prescribed syllabus, yet conventional library catalogues primarily answer a narrower question: whether a book is available. They do not indicate whether a book adequately covers the student's syllabus, whether its explanations suit the student's level, where the physical copy is located, or which legitimate alternatives exist when it is issued.

Granthवेध is an academic resource discovery system that treats these questions as one integrated problem. It combines a normalized library catalogue in PostgreSQL, a structured university syllabus hierarchy, explainable recommendation logic, evidence-grounded question answering and physical book localization, exposed through a FastAPI backend and a React frontend that is also packaged as an Android application with Capacitor.

This report documents the system as actually implemented at the time of writing: the catalogue and location modules, the syllabus upload, extraction, parsing, review and verification workflow, the librarian administration interface, the student catalogue and verified-syllabus viewer, the schematic library map, and the Android packaging. Semantic content indexing, the recommendation scoring engine, the retrieval-augmented assistant and the 3D library visualization are presented strictly as planned future work. The implemented system is verified by 45 backend automated tests, 34 frontend tests and 3 live integration tests. No claim is made about improved learning outcomes, since no formal learning study has been conducted.

# TABLE OF CONTENTS

Chapter 1 Introduction

Chapter 2 Problem Statement

Chapter 3 Objectives and Scope

Chapter 4 Literature Review

Chapter 5 Existing and Proposed System

Chapter 6 Feasibility Study

Chapter 7 Requirement Analysis

Chapter 8 Technology Stack

Chapter 9 System Design and Architecture

Chapter 10 Database Design

Chapter 11 System Implementation

Chapter 12 User Interface Design

Chapter 13 Algorithms and Methodology

Chapter 14 Testing and Validation

Chapter 15 Results and Discussion

Chapter 16 Limitations and Future Scope

Chapter 17 Conclusion

Chapter 18 References

Appendices

# LIST OF ABBREVIATIONS

API - Application Programming Interface

APK - Android Application Package

Alembic - Database migration tool for SQLAlchemy

CRUD - Create, Read, Update and Delete

CSV - Comma-Separated Values

DFA - Deterministic Finite Automaton (syllabus terminology only)

DFD - Data Flow Diagram

ER - Entity-Relationship

FAISS - Facebook AI Similarity Search

FK - Foreign Key

FastAPI - Python web framework used for the backend

HTTP / HTTPS - HyperText Transfer Protocol / Secure

JSON / JSONB - JavaScript Object Notation / binary JSON in PostgreSQL

LLM - Large Language Model

OCR - Optical Character Recognition

ORM - Object-Relational Mapper

PDF - Portable Document Format

PK - Primary Key

RAG - Retrieval-Augmented Generation

REST - Representational State Transfer

RGPV - Rajiv Gandhi Proudyogiki Vishwavidyalaya

SQL - Structured Query Language

UI / UX - User Interface / User Experience

UML - Unified Modeling Language

# CHAPTER 1

## INTRODUCTION

### 1.1 Background

Academic libraries hold large collections, but their catalogue systems are largely inventory systems: they record titles, authors, editions and availability. A student, however, arrives with a different instrument - a syllabus - and a different question: which of these books actually helps me learn the prescribed topics? The distance between an available book and a suitable book is bridged today by manual searching, senior students' advice and trial and error.

Granthवेध (from Granth, "book", and Vedh, "insight") is an attempt to close that gap. It is conceived as an intelligent discovery layer that sits on top of an existing library catalogue rather than replacing it. Its four organizing dimensions are academic relevance (does the resource cover my syllabus?), learning suitability (is it appropriate for my level?), physical accessibility (where exactly is it in the library?) and digital accessibility (what legitimate alternatives exist if it is issued?).

### 1.2 Motivation

The project began with an observed, concrete difficulty: a semester syllabus spans multiple subjects, each recommended with several books, and a single library copy may be shared by an entire class. Students therefore need not only metadata search but evidence: which book covers which unit, how deep the coverage is, and where the nearest available copy sits.

### 1.3 Project Identity

Granthवेध is a full-stack application consisting of a PostgreSQL database, a layered FastAPI backend, a React and TypeScript frontend shared between web and Android (via Capacitor), and a document-processing pipeline for syllabus PDFs. The AI capabilities are introduced in phases; the present report distinguishes precisely between what exists and what is planned.

### 1.4 Organization of the Report

Chapters 2 and 3 state the problem, objectives and scope. Chapters 4 and 5 position the work against existing systems. Chapters 6 to 9 cover feasibility, requirements, the technology stack and the architecture. Chapters 10 to 13 document the database, implementation, interface and algorithms. Chapters 14 and 15 report testing and results as measured, and Chapters 16 to 18 record limitations, future scope, conclusions and references.

# CHAPTER 2

## PROBLEM STATEMENT

A university student preparing for one semester typically depends on several textbooks, reference books, laboratory manuals and digital resources. Conventional library catalogues support metadata search - title, author, ISBN, subject, availability - but they do not help the student decide which book to use for a specific syllabus topic.

This produces a set of concrete difficulties. First, students cannot easily identify the most suitable book among many available resources. Second, mapping syllabus topics to actual book contents is almost entirely manual. Third, a book may be relevant to the subject as a whole while inadequately covering a required unit. Fourth, locating a physical copy inside a large library consumes time. Fifth, when the recommended book is issued, students often do not know which alternatives are authorized or available. Sixth, understanding one topic may require searching through several books without any consolidated evidence. Seventh, no conventional system combines academic relevance, learning suitability, content-level retrieval and physical accessibility in a single student-oriented workflow.

The project's primary research question is therefore: can a syllabus-aware recommendation system that combines semantic book-content retrieval, topic-coverage analysis and learner preferences improve academic resource recommendation relevance compared with conventional keyword-based library search? The present report documents the infrastructure and the syllabus intelligence required to investigate that question; it does not claim that the question has already been answered empirically.

# CHAPTER 3

## OBJECTIVES AND SCOPE

### 3.1 Objectives

The project pursues the following objectives, in the order in which they are developed:

1. To model books and their individual physical copies separately, with reliable library location data.
2. To structure university syllabi into universities, programs, branches, semesters, subjects, units and topics, with a human verification step before data becomes authoritative.
3. To index authorized book content and map it to syllabus topics using semantic representations (planned).
4. To recommend resources with an explicit, explainable and testable scoring model rather than an opaque model decision (planned).
5. To answer academic questions from indexed content with citations to book, chapter and page (planned, RAG).
6. To localize recommended resources physically in the library and digitally through authorized alternatives.

### 3.2 Scope: Implemented

The implemented scope covers the catalogue (books, authors, subjects, copies), the physical location hierarchy, the academic structure, syllabus document upload and processing, heuristic parsing into structured sections, the review and verification workflow, the librarian administration interface, the student catalogue and verified-syllabus viewer, the schematic library map, CSV import, runtime server configuration, and the Android application package.

### 3.3 Scope: Planned

Content indexing and embeddings, hybrid retrieval, the recommendation engine, the RAG assistant, digital resource discovery, notifications, issue/return integration, 3D library visualization, authentication and role-based access are outside the implemented scope and are documented as future work.

# CHAPTER 4

## LITERATURE REVIEW

The relevant body of work falls into several recognized categories, each of which solves part of the problem.

Library management systems (for example Koha and commercial ILS products) manage holdings, circulation and MARC-style catalogue records. Digital library platforms add full-text access to repositories of documents. Semantic search research replaces literal keyword matching with vector representations of meaning, typically using sentence embeddings and approximate nearest-neighbour indexes such as FAISS. Retrieval-Augmented Generation (RAG) grounds language-model output in retrieved passages, which reduces unsupported answers and enables citation. Indoor positioning and wayfinding research addresses locating objects inside buildings. Recommendation systems research provides explicit scoring, collaborative filtering and content-based techniques applicable to education.

Each capability exists individually in the literature and in products. The gap addressed by this project is their integration around a specific user - the university student - and a specific artifact - the university syllabus. Granthवेध therefore does not claim novelty for semantic search, RAG or library automation as such; it studies whether combining them with syllabus awareness produces a more useful discovery workflow.

Formal citations to specific papers and product documentation will be added to Chapter 18 before final submission. No citation is presented here that has not been verified.

# CHAPTER 5

## EXISTING AND PROPOSED SYSTEM

### 5.1 Existing System

The existing library system is a conventional catalogue. A librarian records book metadata and copies, and students search by title, author or subject. The system answers "is this book in the library?" It does not know the syllabus, cannot compare a book's content with a unit, does not rank books for a topic, and treats location as a text field rather than a navigable hierarchy. Availability is typically stored as a value that can drift out of date.

### 5.2 Limitations of the Existing System

- No connection between catalogue records and the university syllabus.
- No content-level analysis of books.
- No explanation of why a book is recommended.
- Weak location support inside the building.
- No consolidated view of alternatives when a copy is issued.

### 5.3 Proposed System

Granthवेध adds an intelligent layer while keeping the library as the system of record for holdings. It structures the syllabus, links parsed subject sections to catalogue subjects, lets librarians verify the structure, and exposes the result to students. Availability is derived from copy statuses rather than stored separately, and each copy resolves to a full location path (library, floor, section, rack, shelf) that can drive both text instructions and a visual map.

### 5.4 Differentiation

The differentiator is not any single technology but the workflow: a student selects their academic context, searches or asks a question, discovers suitable and available books with explanations, explores evidence with source references, and locates the physical or digital resource - within one interface.

# CHAPTER 6

## FEASIBILITY STUDY

### 6.1 Technical Feasibility

The system is built entirely on mature open-source components: PostgreSQL for relational data, FastAPI and SQLAlchemy for the backend, React and TypeScript for the frontend, PyMuPDF for PDF processing, and Capacitor for Android packaging. All have been installed and exercised on the development machine (Windows, Python 3.14, Node 24, PostgreSQL 19, Android SDK with Java 21). The Android APK has been compiled and installed on a physical device, demonstrating technical feasibility rather than assuming it.

### 6.2 Economic Feasibility

All components are free or already licensed by the institution. No paid AI inference is required for the implemented phases; planned local inference uses Ollama, which runs without API fees subject to hardware limits. Development hardware is standard student hardware.

### 6.3 Operational Feasibility

The librarian workflow mirrors existing practice - records are entered through forms and reviewed before verification - so it requires no programming knowledge. Students use a familiar search interface. The system complements, rather than replaces, the existing library management system.

### 6.4 Schedule Feasibility

The project follows a phase-wise plan with testing after each phase, allowing partial functionality to remain demonstrable at any point (catalogue, admin, syllabus, mobile) rather than depending on a final integration.

### 6.5 Legal and Ethical Feasibility

Only content the institution is legally permitted to use will be indexed. The system does not distribute unauthorised copyrighted PDFs and links only to authorized digital resources. Uploaded syllabus documents are institutional academic documents handled within the project's storage.

# CHAPTER 7

## REQUIREMENT ANALYSIS

### 7.1 Actors

- **Student:** searches the catalogue, views books, availability and locations, browses verified syllabi, and (in later phases) asks questions.
- **Librarian:** manages books, copies, authors, subjects, locations, academic structure, and syllabus documents; reviews and verifies parsed structures.
- **Administrator:** will manage roles and system configuration (authentication is a later phase).

### 7.2 Functional Requirements (Implemented)

1. The system shall maintain book metadata, including multiple ordered authors and a subject.
2. The system shall maintain individual physical copies with unique accession numbers and statuses.
3. The system shall maintain a Library → Floor → Section → Rack → Shelf hierarchy.
4. The system shall prevent a copy from being marked available unless it has a shelf assignment.
5. The system shall derive availability from copy statuses.
6. The system shall support book search by title, author, ISBN, subject, publisher and description text.
7. The system shall display a book's copies with their full location path.
8. The system shall allow librarians to upload syllabus PDFs with validation and duplicate detection.
9. The system shall extract page-level text from syllabus PDFs and flag scanned pages that require OCR.
10. The system shall parse extracted text into subject sections, units and topics.
11. The system shall allow a librarian to assign a section to a subject, edit units and topics, and verify the section.
12. The system shall prevent editing of verified sections.
13. The system shall maintain universities, programs, branches and semesters.
14. The system shall import books from CSV with per-row error reporting.
15. The system shall let the user change the API server address at runtime.

### 7.3 Functional Requirements (Planned)

Semantic retrieval, recommendation ranking, RAG answers with validated citations, digital-resource discovery, notifications, issue/return integration and 3D localization are planned and not implemented.

### 7.4 Non-Functional Requirements

- **Correctness and integrity:** database constraints enforce invariants (unique accession numbers, available-requires-shelf, referential actions).
- **Modularity:** layered backend with clear responsibilities and reusable frontend components.
- **Usability:** responsive interface with loading, empty and error states; clear academic visual language.
- **Security:** passwords and secrets only in local environment files, never committed; no credentials exposed in logs or documentation. Authentication is not yet implemented and the current endpoints are open on the local network.
- **Performance:** paginated lists and indexed foreign keys; extraction runs as a background task.
- **Portability:** the same frontend codebase serves web and Android.
- **Testability:** automated backend and frontend suites run without manual steps.

# CHAPTER 8

## TECHNOLOGY STACK

The stack was chosen to keep one language for the backend and AI work (Python), one for the frontend (TypeScript), and a single relational source of truth (PostgreSQL).

Backend: Python 3.14, FastAPI 0.168, Pydantic 2.14, SQLAlchemy 2.1, Alembic 1.20, psycopg 3.3, Uvicorn. FastAPI provides typed routing, automatic OpenAPI documentation and dependency injection; SQLAlchemy provides the ORM and migrations via Alembic.

Database: PostgreSQL 19, chosen for relational integrity, indexing, JSONB support (used for book keywords) and full-text search capability reserved for the retrieval phase.

Document processing: PyMuPDF 1.28 for PDF text extraction; python-multipart for uploads.

Frontend: React 19.3, TypeScript 7, Vite 8.4, Tailwind CSS 4.3, React Router 7.

Mobile: Capacitor 8 wrapping the same frontend in a native Android WebView container; Gradle 9.8 / Java 21 / Android SDK for the APK.

Testing: Pytest 8 and HTTPX on the backend; Vitest 5, React Testing Library and jsdom on the frontend.

Planned AI layer: Sentence Transformers for embeddings, FAISS for vector similarity, Ollama for local LLM inference. These are not part of the implemented system.

# CHAPTER 9

## SYSTEM DESIGN AND ARCHITECTURE

### 9.1 Architectural Style

Granthवेध uses a modular client-server architecture. The React client communicates over HTTP with the FastAPI backend, which is the only component that accesses PostgreSQL. This separation allows the same backend to serve web and Android clients, and keeps database authority in one place.

### 9.2 Backend Layering

The backend is layered as API routers → services → repositories → ORM models, with Pydantic schemas as the boundary contract. Routers handle HTTP concerns; services own business rules and transactions; repositories build queries; models define the schema mapping. This prevents a monolithic backend file and makes each layer independently testable.

### 9.3 Major Modules

- **Catalogue module:** books, authors, subjects, copies, search and availability.
- **Localization module:** library hierarchy and location resolution.
- **Academic module:** universities, programs, branches, semesters.
- **Syllabus module:** document upload, extraction worker, parser, sections/units/topics, review and verification.
- **Administration module:** the librarian interface consuming the same APIs.
- **Student module:** catalogue, book detail, verified syllabus viewer and library map.

### 9.4 Design Principles

PostgreSQL is the source of truth and any future vector index is only a retrieval aid. Recommendation logic will remain separate from the language model. Hybrid retrieval will combine lexical and semantic search. Page-level source metadata is preserved for future citations. OCR is conditional. The core is built before advanced visualization. Integrity is enforced by the database, not only by application code.

### 9.5 Architecture Diagrams

The overall architecture diagram, DFD levels 0 and 1, use-case diagram, sequence diagram for book search and activity diagram for book entry are provided as separate Mermaid sources in docs/minor_project_report/diagrams. They are derived from this implemented structure; the AI recommendation workflow diagram is explicitly labelled as planned.
