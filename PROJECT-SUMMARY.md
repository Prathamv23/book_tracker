# Book Tracker Project Summary

## Project overview

Book Tracker is a learning web application for managing a personal book collection, tracking reading progress, and viewing reading statistics. The project favors readable, beginner-friendly code.

## Technology and setup

- HTML5, Tailwind CSS v4, and Vanilla JavaScript.
- Fetch API communicates with json-server v1 beta.
- API URL configuration is read from `.env` by `scripts/generate-config.js`, which generates `src/config.js` for the browser. Do not put `.env` values in this document.
- `package.json` provides `dev:css`, `build:css`, and `dev:api` scripts. The CSS scripts use the Tailwind CLI; `dev:api` generates browser configuration and starts json-server on port 3000.
- `localStorage` is used for the selected sort order.
- The project is currently on `feature/app-modularization`.

## Current files and data

- `index.html`: semantic page, controls, dialogs, card template, and stylesheet/script links.
- `src/app.js`: application coordination, state, and event listeners.
- `src/api.js`: browser API requests for loading, creating, updating, and deleting books.
- `src/covers.js`: Open Library cover lookup, safe URL validation, and missing-cover backfill.
- `src/books.js`: book collection validation, progress rules, search/filter/sort, and statistics calculations.
- `src/ui.js`: DOM references, rendering, form and dialog presentation, theme toggle, and toast messages.
- `src/storage.js`: saved sort preference reads and writes.
- `src/input.css`: Tailwind v4 entry point.
- `assets/css/output.css`: generated Tailwind stylesheet.
- `scripts/generate-config.js`: generates browser API configuration from `.env`.
- `db.json`: json-server data, including a `books` collection and existing book records. Records were inspected but not changed for this documentation task.
- `AGENTS.md`: coding, workflow, safety, and documentation instructions.
- `PROJECT-SUMMARY.md`: beginner-friendly record of current implementation and verification status.

The five planned modularization steps are implemented: API requests are in `src/api.js`, cover lookup/backfill are in `src/covers.js`, book data logic is in `src/books.js`, UI rendering/presentation are in `src/ui.js`, and sort preference storage is in `src/storage.js`. Application state, event listeners, and coordination remain in `src/app.js`.

## Implemented functionality

### Book collection management and reading progress

- **Purpose and user actions:** Users can add, view, edit, and delete books; choose a reading status; enter a rating and optional details; and track progress.
- **How it works:** `ui.js` collects and validates form fields, and `app.js` coordinates adding, editing, and deleting. API requests are made by `src/api.js`, which reads the existing generated `window.BOOK_TRACKER_CONFIG`. Progress is fixed at 0% for To Read and 100% for Finished; Reading accepts 0–100%.
- **Important files/functions:** `src/ui.js`: `collectBookFormData`, `openAddDialog`, `updateProgressHelp`; `src/app.js`: `loadBooks`, `saveBook`, `openEditDialog`, `confirmDeleteBook`; `src/api.js`: `getBooks`, `createBook`, `updateBook`, `deleteBook`.
- **API and data:** GET and POST use the configured `/books` endpoint; PATCH and DELETE use `/books/:id`. Records use `id`, `title`, `author`, `status`, `rating`, optional `description` and `publicationYear`, `progress`, and optional `coverUrl`.
- **Validation and errors:** `validateBookCollection()` checks API collections and requires valid IDs, nonempty titles/authors, approved statuses, and integer ratings from 1 to 5. Form validation also checks positive publication year and progress from 0 to 100. HTTP failures are checked through `response.ok`; loading and API error states are present.
- **Verification status:** Application code is present. Cover-related mocked add/edit flows passed as recorded below. The extracted API functions passed mocked GET, POST, PATCH, and DELETE checks, including request URLs, payloads, and HTTP failure messages. A module startup smoke check with DOM stubs loaded `app.js`, called GET, and rendered the empty state. A live GET check found localhost:3000 unavailable; live CRUD and browser runtime checks remain pending. Module-aware syntax checks passed; plain `node --check src/app.js` does not apply because `package.json` explicitly uses CommonJS while the browser entry is an ES module.

### Search, status filtering, sorting, and statistics

- **Purpose and user actions:** Users can search by title or author, filter by reading status, sort by rating or title, clear search/status filters, and see collection statistics.
- **How it works:** `getVisibleBooks()` receives the complete collection and current controls, then creates and sorts a separate list for display. `calculateStatistics()` receives the complete `bookList`, so filters do not change dashboard totals. Sort preference reads and writes are handled by `src/storage.js` using `localStorage`.
- **Important files/functions:** `src/books.js`: `validateBookCollection`, `getBookProgress`, `getVisibleBooks`, private `shouldComeBefore`, `calculateStatistics`; `src/app.js`: `loadBooks`, `renderBooks`, `updateStatistics`, `clearSearchAndStatusFilters`; `src/storage.js`: `getSavedSortOrder`, `saveSortOrder`.
- **API and data:** No additional API calls or data changes are used for these controls.
- **Validation and errors:** Saved sort values are checked against approved values, and storage errors fall back to the default order. Loading and API-error guards prevent filtering events from replacing those states.
- **Tests actually performed:** Inline Node checks verified title and author search with case differences and outer spaces, combined search/status filtering, all status choices, default collection order, all four sort modes, and stable ordering for equal ratings. Checks also verified sort preference persistence, invalid and unavailable `localStorage` handling, and Clear Filters resetting only search/status while preserving sort. Rendering checks verified empty, no-match, and matching-result transitions; loading and API-error guards preserved their states. Statistics checks confirmed counts and average rating still use the full collection while results are filtered.
- **Final PR-preparation checks:** 24 inline Node assertions passed. `node --check src/app.js` passed, and `npm run build:css` completed successfully.
- **Remaining verification:** These were logic checks using fixtures and DOM/state doubles, not browser interaction tests against live json-server data. No automated project test suite is configured; `npm test` is currently the default placeholder script.

### Book cover lookup and automatic backfill

- **Purpose and user actions:** A cover is looked up when adding a book or when an existing book needs a cover. Users see a placeholder when no reliable cover is available or an image fails.
- **How it works:** `src/covers.js` exports `findBookCover()`, which queries the Open Library Search API with title and author, normalizes matching text, requires a matching author and title, validates a positive `cover_i`, and returns a safe HTTPS cover URL. `saveBook()` includes a found URL in POST/PATCH data, retries lookup for an edited book that has no valid cover, and preserves a valid old cover when lookup fails. After the initial render, `app.js` starts `backfillMissingCovers(bookList)` without awaiting it. Backfill processes missing/invalid covers sequentially, rechecks each book, PATCHes only `coverUrl`, updates that book in the passed collection, and reports whether anything changed so `app.js` can rerender. `createBookCard()` validates the saved URL and switches to the placeholder on image error.
- **Important files/functions:** `src/covers.js`: `getSafeCoverUrl`, `findBookCover`, `backfillMissingCovers` (matching helpers remain private); `src/app.js`: `loadBooks`, `updateBookshelfAfterCoverBackfill`, `saveBook`, `createBookCard`; `src/api.js`: `updateBook`.
- **API and data:** Open Library Search API is used only for cover lookup. json-server POST/PATCH stores the optional `coverUrl`; backfill PATCH payloads contain only that field.
- **Validation and errors:** Lookup checks response shape and cover IDs; it handles HTTP, parsing, network, and timeout failures. Lookup errors do not block book saves. Lookup and backfill failures produce console warnings. Only HTTPS URLs from `covers.openlibrary.org` are rendered.
- **Tests actually performed:** Live Open Library lookup returned cover URLs for Atomic Habits / James Clear, Harry Potter and the Philosopher's Stone / J. K. Rowling, Rich Dad Poor Dad / Robert Kiyosaki, Ramayan / Valmiki, and Ice / Anna Kavan. HEAD requests for those five image URLs returned HTTP 200. Mocked application-flow checks confirmed cover URLs in POST payloads, save without a match, edit lookup/preservation behavior, matching rejection cases, and image placeholder fallback. Mocked backfill checks confirmed cover-only PATCH payloads, preservation of other fields, continuation after a PATCH failure, overlap protection, rechecks for deleted/edited books, and guard reset.
- **Latest extraction checks:** Module-aware syntax checks passed for `app.js`, `api.js`, and `covers.js`. Import/export checks passed. Mocked tests passed for diacritic and punctuation normalization, author initials/middle names, unrelated authors, the single-word title safeguard, valid/missing/invalid cover URLs, no match, lookup failure, PATCH failure and continuation, cover-only PATCH payloads, unchanged book fields, stale-book rechecks, overlap protection, and `finally` guard reset. A startup smoke check with DOM stubs confirmed that the first bookshelf render happens before a pending backfill completes and that a successful backfill triggers a rerender.
- **Remaining verification:** A real POST/PATCH/GET cycle with local json-server and browser-based rendering have not been verified in the latest cover checks. The local API endpoint was unavailable during that check.

### Page design, dialogs, and theme

- **Purpose and user actions:** The page presents a responsive bookshelf, statistics, Add/Edit and Delete dialogs, loading/error/empty states, toast region, and a dark/light theme toggle.
- **How it works:** `index.html` supplies semantic elements and the card template. `createBookCard()` fills a cloned template using safe DOM text operations. `toggleTheme()` switches the root `dark` class; `index.html` starts with that class.
- **Important files/functions:** `index.html`; `src/ui.js`: `toggleTheme`, `showToast`, `createBookCard`, `renderBooks`, `showApiError`, and UI element references; `src/app.js`: dialog coordination and all application interaction listeners; Tailwind input and generated CSS are in `src/input.css` and `assets/css/output.css`.
- **Validation and errors:** Labels, accessible names, dialog semantics, and live status/error regions are present. User-provided book text is assigned with `textContent`.
- **Known gaps/status:** Theme switching is wired, but the JavaScript does not persist a theme preference. Grid/List controls and their layout hooks were removed while completing Search, Filter, and Sort; the bookshelf uses its responsive grid layout. Browser-based responsive and dialog testing has not been recorded as completed.

## Pending functionality and known issues

- The planned API, covers, books, UI, and storage modules have been extracted. `src/app.js` remains the application entry point and state coordinator.
- Grid/List view switching is currently excluded; the view buttons and list-layout hooks were removed from `index.html`.
- Theme choice is not saved in `localStorage`.
- The API error state has no in-page retry button. Reloading the page starts another collection request; successful add/edit/delete actions also request the collection again.
- Live CRUD integration and browser verification should be run with json-server available.
- `package.json` has no project test suite yet; its `test` script is the npm placeholder.

## Important technical decisions

- Keep `bookList` as the complete collection; filtering and sorting operate on a copied visible list.
- Calculate statistics from the complete collection.
- Use Fetch API and json-server for book records; use Open Library only for optional covers.
- Keep `coverUrl` optional so lookup failure never prevents saving a book.
- Use `localStorage` only for UI preferences, currently the sort order.
- Generated `src/config.js` exposes the configured API URL to browser code; never store or document secret values here.
- `index.html` loads generated `src/config.js` before the ES module entry point. `src/app.js` imports API functions from `src/api.js`; `package.json` remains CommonJS for the Node configuration generator.
- Cover backfill receives the existing `bookList` from `app.js`, updates only `coverUrl`, and returns a boolean; `app.js` owns rerendering so the covers module does not depend on the UI.
- `books.js` receives the complete collection and control values through function parameters. It returns a new visible array and never mutates the source collection; statistics are calculated from the full collection.
- `ui.js` receives the current collection, view controls, and loading/error flags from `app.js` when rendering. It does not own application state or register application interaction listeners; those remain in `app.js`.
- `ui.js` also owns loading and dialog presentation; `app.js` selects the book records, owns edit/delete state, and coordinates when those UI functions run.
- `storage.js` owns the `book-tracker-sort-order` localStorage key and allowed sort values. Invalid, missing, or unavailable storage values fall back to `default` without stopping the application.

## Feature implementation history

1. Project scaffold, npm scripts, Tailwind v4 input, generated CSS, json-server data, and project instructions were established.
2. Semantic HTML, responsive Tailwind page foundation, bookshelf template, dialogs, empty/loading/error states, and dark theme UI were added.
3. CRUD, validation, statistics, reading progress, and generated API configuration were implemented in `src/app.js`.
4. Search, status filtering, sorting, sort preference storage, and state-transition handling were implemented in `src/app.js`.
5. Open Library cover lookup and automatic missing-cover backfill were added and refined. The latest cover-specific tests are listed above; real local json-server integration remains pending verification.
6. JavaScript modularization was proposed as a planning exercise only.
7. This permanent documentation-maintenance rule and initial project summary were added.
8. Search, status filtering, sorting, localStorage handling, clear-filter behavior, statistics, and render-state guards were verified with inline Node checks. Grid/List controls and their layout hooks were removed; the four-control toolbar uses a matching Tailwind grid utility.
9. The API request functions were extracted into `src/api.js`; `src/app.js` imports them and remains the application coordinator. Module-aware syntax checks, mocked GET/POST/PATCH/DELETE checks, and a module startup smoke check with DOM stubs passed. The local API was unavailable and browser runtime verification remains pending.
10. Cover URL validation, Open Library matching, and automatic backfill were extracted into `src/covers.js`. Module-aware syntax/import checks and mocked matching, failure, backfill, and nonblocking-render checks passed. The local API and browser tests were unavailable/pending.
11. Collection validation, progress, filtering/sorting, and statistics calculations were extracted into `src/books.js`. Module-aware syntax and import/export checks plus fixture tests passed for valid/invalid collection data, all progress states, search/filter combinations, sort options and stable ties, no mutation, and full-collection statistics. An app startup smoke check with DOM stubs passed; no live API or browser test was performed.
12. DOM references and UI presentation functions were extracted into `src/ui.js`. Module-aware syntax/import checks and DOM-stub tests passed for rendering states, full-list statistics, image fallback, form validation, Add Book dialog, progress help, toast, and theme switching. App startup tests confirmed listeners remain in `app.js`, are registered once, and Add/Edit/Delete dialog actions remain wired. No live browser test was performed.
13. Sort preference reads/writes and their key/allowed values were extracted into `src/storage.js`. Module-aware syntax and import/export checks passed. Mocked storage tests passed for every valid sort, missing/invalid values, unavailable storage, read/write exceptions, and persistence across module reload; an app startup test confirmed saved sort loading and sort-change persistence. No browser test was performed.
14. Integration review moved loading-state and edit/delete dialog presentation into `src/ui.js`, leaving record selection and application state in `src/app.js`. All six modules passed module-aware syntax checks; static checks confirmed the dependency graph is acyclic, `app.js` is the only module entry, generated config loads before it, and application listeners are registered in `app.js`. Mocked API/module checks passed for GET/POST/PATCH/DELETE, collection validation, progress, search/filter/sort, statistics, cover lookup/backfill, cover URL validation, and cover-only backfill PATCH. DOM-stub checks passed for loading/error/empty/no-match/matching states, dialog presentation, toast, cover rendering/fallback, and full-collection statistics. A mocked app flow passed add-with-cover, edit, delete, empty-state refresh, and statistics checks. The local API was unavailable and browser tests were not performed. The API error panel has no in-page retry control; retry through a page reload remains possible.
