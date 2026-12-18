# Book Tracker Project Summary

## Project overview

Book Tracker is a learning web application for managing a personal book collection, tracking reading progress, and viewing reading statistics. The project favors readable, beginner-friendly code.

## Technology and setup

- HTML5, Tailwind CSS v4, and Vanilla JavaScript.
- Fetch API communicates with json-server v1 beta.
- API URL configuration is read from `.env` by `scripts/generate-config.js`, which generates `src/config.js` for the browser. Do not put `.env` values in this document.
- `package.json` provides `dev:css`, `build:css`, and `dev:api` scripts. The CSS scripts use the Tailwind CLI; `dev:api` generates browser configuration and starts json-server on port 3000.
- `localStorage` is used for the selected sort order.
- The project is currently on `feature/search-filter-sort` (observed during the documentation setup task).

## Current files and data

- `index.html`: semantic page, controls, dialogs, card template, and stylesheet/script links.
- `src/app.js`: current application logic and event listeners.
- `src/input.css`: Tailwind v4 entry point.
- `assets/css/output.css`: generated Tailwind stylesheet.
- `scripts/generate-config.js`: generates browser API configuration from `.env`.
- `db.json`: json-server data, including a `books` collection and existing book records. Records were inspected but not changed for this documentation task.
- `AGENTS.md`: coding, workflow, safety, and documentation instructions.
- `PROJECT-SUMMARY.md`: beginner-friendly record of current implementation and verification status.

The current implementation is in one JavaScript file. Splitting it into modules was discussed as a plan only; no module migration has been implemented.

## Implemented functionality

### Book collection management and reading progress

- **Purpose and user actions:** Users can add, view, edit, and delete books; choose a reading status; enter a rating and optional details; and track progress.
- **How it works:** `collectBookFormData()` trims and validates form values. `saveBook()` chooses create or edit, then refreshes the collection. `confirmDeleteBook()` sends a confirmed deletion. Progress is fixed at 0% for To Read and 100% for Finished; Reading accepts 0–100%.
- **Important files/functions:** `src/app.js`: `collectBookFormData`, `loadBooks`, `createBook`, `updateBook`, `deleteBook`, `saveBook`, `openEditDialog`, `confirmDeleteBook`, `updateProgressHelp`.
- **API and data:** GET and POST use the configured `/books` endpoint; PATCH and DELETE use `/books/:id`. Records use `id`, `title`, `author`, `status`, `rating`, optional `description` and `publicationYear`, `progress`, and optional `coverUrl`.
- **Validation and errors:** Required title/author, approved status, rating 1–5, positive publication year, and progress 0–100 are checked. HTTP failures are checked through `response.ok`; loading and API error states are present.
- **Verification status:** Application code is present. Cover-related mocked add/edit flows passed as recorded below. A full live CRUD run against json-server has not been verified in the latest checks because localhost:3000 was unavailable at that time.

### Search, status filtering, sorting, and statistics

- **Purpose and user actions:** Users can search by title or author, filter by reading status, sort by rating or title, clear search/status filters, and see collection statistics.
- **How it works:** `getVisibleBooks()` creates and sorts a separate list for display. The complete `bookList` remains the source for statistics. Sorting is saved and loaded through `localStorage`.
- **Important files/functions:** `src/app.js`: `shouldComeBefore`, `getVisibleBooks`, `renderBooks`, `clearSearchAndStatusFilters`, `updateStatistics`, `getSavedSortOrder`, `saveSortOrder`.
- **API and data:** No additional API calls or data changes are used for these controls.
- **Validation and errors:** Saved sort values are checked against approved values, and storage errors fall back to the default order. Loading and API-error guards prevent filtering events from replacing those states.
- **Tests actually performed:** Inline Node checks verified title and author search with case differences and outer spaces, combined search/status filtering, all status choices, default collection order, all four sort modes, and stable ordering for equal ratings. Checks also verified sort preference persistence, invalid and unavailable `localStorage` handling, and Clear Filters resetting only search/status while preserving sort. Rendering checks verified empty, no-match, and matching-result transitions; loading and API-error guards preserved their states. Statistics checks confirmed counts and average rating still use the full collection while results are filtered.
- **Final PR-preparation checks:** 24 inline Node assertions passed. `node --check src/app.js` passed, and `npm run build:css` completed successfully.
- **Remaining verification:** These were logic checks using fixtures and DOM/state doubles, not browser interaction tests against live json-server data. No automated project test suite is configured; `npm test` is currently the default placeholder script.

### Book cover lookup and automatic backfill

- **Purpose and user actions:** A cover is looked up when adding a book or when an existing book needs a cover. Users see a placeholder when no reliable cover is available or an image fails.
- **How it works:** `findBookCover()` queries the Open Library Search API with title and author, normalizes matching text, requires a matching author and title, validates a positive `cover_i`, and returns an HTTPS cover URL. `saveBook()` includes a found URL in POST/PATCH data, retries lookup for an edited book that has no valid cover, and preserves a valid old cover when lookup fails. `backfillMissingCovers()` processes missing/invalid covers after collection load, rechecks the current book, and PATCHes only `coverUrl`. `createBookCard()` validates the saved URL and switches to the placeholder on image error.
- **Important files/functions:** `src/app.js`: `getSafeCoverUrl`, `normalizeBookMatchText`, `authorsMatch`, `titlesMatch`, `findBookCover`, `createBook`, `updateBook`, `backfillMissingCovers`, `loadBooks`, `saveBook`, `createBookCard`.
- **API and data:** Open Library Search API is used only for cover lookup. json-server POST/PATCH stores the optional `coverUrl`; backfill PATCH payloads contain only that field.
- **Validation and errors:** Lookup checks response shape and cover IDs; it handles HTTP, parsing, network, and timeout failures. Lookup errors do not block book saves. Lookup and backfill failures produce console warnings. Only HTTPS URLs from `covers.openlibrary.org` are rendered.
- **Tests actually performed:** Live Open Library lookup returned cover URLs for Atomic Habits / James Clear, Harry Potter and the Philosopher's Stone / J. K. Rowling, Rich Dad Poor Dad / Robert Kiyosaki, Ramayan / Valmiki, and Ice / Anna Kavan. HEAD requests for those five image URLs returned HTTP 200. Mocked application-flow checks confirmed cover URLs in POST payloads, save without a match, edit lookup/preservation behavior, matching rejection cases, and image placeholder fallback. Mocked backfill checks confirmed cover-only PATCH payloads, preservation of other fields, continuation after a PATCH failure, overlap protection, rechecks for deleted/edited books, and guard reset.
- **Remaining verification:** A real POST/PATCH/GET cycle with local json-server and browser-based rendering have not been verified in the latest cover checks. The local API endpoint was unavailable during that check.

### Page design, dialogs, and theme

- **Purpose and user actions:** The page presents a responsive bookshelf, statistics, Add/Edit and Delete dialogs, loading/error/empty states, toast region, and a dark/light theme toggle.
- **How it works:** `index.html` supplies semantic elements and the card template. `createBookCard()` fills a cloned template using safe DOM text operations. `toggleTheme()` switches the root `dark` class; `index.html` starts with that class.
- **Important files/functions:** `index.html`; `src/app.js`: `toggleTheme`, `showToast`, `createBookCard`, `renderBooks`, dialog functions, and their event listeners; Tailwind input and generated CSS are in `src/input.css` and `assets/css/output.css`.
- **Validation and errors:** Labels, accessible names, dialog semantics, and live status/error regions are present. User-provided book text is assigned with `textContent`.
- **Known gaps/status:** Theme switching is wired, but the JavaScript does not persist a theme preference. Grid/List controls and their layout hooks were removed while completing Search, Filter, and Sort; the bookshelf uses its responsive grid layout. Browser-based responsive and dialog testing has not been recorded as completed.

## Pending functionality and known issues

- The planned JavaScript module split (`api.js`, `covers.js`, `books.js`, `ui.js`, and `storage.js`) has not been implemented.
- Grid/List view switching is currently excluded; the view buttons and list-layout hooks were removed from `index.html`.
- Theme choice is not saved in `localStorage`.
- Live CRUD integration and browser verification should be run with json-server available.
- `package.json` has no project test suite yet; its `test` script is the npm placeholder.

## Important technical decisions

- Keep `bookList` as the complete collection; filtering and sorting operate on a copied visible list.
- Calculate statistics from the complete collection.
- Use Fetch API and json-server for book records; use Open Library only for optional covers.
- Keep `coverUrl` optional so lookup failure never prevents saving a book.
- Use `localStorage` only for UI preferences, currently the sort order.
- Generated `src/config.js` exposes the configured API URL to browser code; never store or document secret values here.

## Feature implementation history

1. Project scaffold, npm scripts, Tailwind v4 input, generated CSS, json-server data, and project instructions were established.
2. Semantic HTML, responsive Tailwind page foundation, bookshelf template, dialogs, empty/loading/error states, and dark theme UI were added.
3. CRUD, validation, statistics, reading progress, and generated API configuration were implemented in `src/app.js`.
4. Search, status filtering, sorting, sort preference storage, and state-transition handling were implemented in `src/app.js`.
5. Open Library cover lookup and automatic missing-cover backfill were added and refined. The latest cover-specific tests are listed above; real local json-server integration remains pending verification.
6. JavaScript modularization was proposed as a planning exercise only.
7. This permanent documentation-maintenance rule and initial project summary were added.
8. Search, status filtering, sorting, localStorage handling, clear-filter behavior, statistics, and render-state guards were verified with inline Node checks. Grid/List controls and their layout hooks were removed; the four-control toolbar uses a matching Tailwind grid utility.
