# Frontend Architecture - Phase 1

React 19 + TypeScript + Vite 8 + Tailwind CSS 4, in `frontend/`.

## Structure

```text
frontend/
├── src/
│   ├── components/
│   │   ├── books/    BookCard, BookCover, AvailabilityBadge, StatusBadge, CopyLocation
│   │   ├── search/   SearchBar, FilterBar
│   │   └── ui/       Button, Chip, EmptyState, ErrorState, Skeleton, Pagination
│   ├── hooks/        useBooks, useBook, useSubjects, useDebouncedValue
│   ├── layouts/      AppLayout (header, main outlet, footer)
│   ├── pages/        CataloguePage, BookDetailPage, NotFoundPage
│   ├── services/     api.ts (fetch client + ApiError), books.ts (catalogue endpoints)
│   ├── test/         setup.ts (jest-dom), fixtures.ts
│   ├── types/        api.ts - TypeScript mirrors of the FastAPI contracts
│   ├── utils/        format.ts
│   ├── App.tsx       routes
│   ├── main.tsx      entry point
│   └── index.css     Tailwind import + design tokens (@theme)
├── .env.example      VITE_API_BASE_URL
├── vite.config.ts    React + Tailwind + Vitest
└── tsconfig.json
```

## Data flow

```text
page component
   -> hook (useBooks / useBook / useSubjects)
      -> service function (searchBooks / getBook / listSubjects)
         -> apiRequest()  (fetch + error normalization)
            -> FastAPI /api/v1
               -> PostgreSQL
```

- No global state library: page state (search text, filters, page) lives in the
  page; server state lives in the hooks, which handle aborting stale requests.
- Search input is debounced (300 ms) before it becomes an API query.

## API configuration

`VITE_API_BASE_URL` comes from `frontend/.env` (git-ignored);
`frontend/.env.example` documents it. The default in code is
`http://127.0.0.1:8000/api/v1`.

## Error model

`apiRequest()` normalizes both backend error shapes into a typed `ApiError`
(`status`, `code`, `message`, `details`):

- domain errors: `{ "error": { "code", "message" } }`
- FastAPI validation errors: `{ "detail": [{ "msg", "loc" }] }` -> summarized
  into `VALIDATION_ERROR`, with field details preserved.
- network failures -> `NETWORK_ERROR` with a readable message.

Pages render `ErrorState` with the message, the code and a retry action.

## UI states

Every data view handles: loading (skeletons with `role="status"`), empty
(explanatory `EmptyState`), error (`role="alert"` + retry) and success.

## Design language

Warm paper background, ink text, one scholarly maroon accent, serif display
type, hairline borders and no dashboard chrome - the interface is built around
the student's discovery flow. Tokens are defined in `src/index.css` with
Tailwind v4 `@theme`.

## Testing

- Vitest + React Testing Library + jsdom.
- `npm test` - 13 unit/component tests: API error normalization, BookCard,
  SearchBar, CataloguePage (loading/success/empty/error+retry), BookDetailPage
  (metadata, copy locations, error).
- `books.integration.test.ts` is opt-in and runs against the live backend:
  `$env:VITE_RUN_INTEGRATION="1"; npm test -- books.integration`.
- `npm run build` runs `tsc --noEmit` followed by a production Vite build.

## Admin / librarian interface

Routes under `/admin` (all writes go through the same FastAPI endpoints):

| Route | Purpose |
|---|---|
| `/admin` | Workspace overview with links to each manager |
| `/admin/books` | Searchable book list with edit / guarded delete |
| `/admin/books/new` | Create a catalogue record |
| `/admin/books/:bookId/edit` | Edit a record (authors ordered, subject, metadata) |
| `/admin/books/:bookId/copies` | Register / edit / delete physical copies |
| `/admin/authors` | Create / edit / delete authors |
| `/admin/subjects` | Create / edit / delete subjects |
| `/admin/locations` | Drill-down Library → Section → Rack → Shelf manager |
| `/admin/academic` | Drill-down University → Program → Branch → Semester manager |
| `/admin/syllabus` | Upload syllabus PDFs, extract text, download / delete documents |
| `/admin/syllabus/:documentId/review` | Assign subjects, edit units/topics, verify sections |

The library is single-floor, so the location UI hides the Floor level: it
reuses the library's one floor (creating a "Ground Floor" only if a library has
none) while the database schema keeps the full hierarchy.

Shared building blocks: `AdminPageHeader`, `FeedbackBanner` (success and API
error feedback with machine codes), `ConfirmDialog` (guarded deletes),
`FormField`, `TextInput` / `TextArea` / `Select`, and `useApiQuery` for
list loading with retry.

Planned managers (next increments): CSV / Excel import will reuse the same
payload builders and services, with a future backend bulk endpoint for
atomicity.
