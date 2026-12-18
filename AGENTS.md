# Book Tracker Project Instructions

## 1. Project Overview

Build a Book Tracker web application where users can manage their personal book collection, track reading progress, and view reading statistics.

This is a learning project. Prioritize clean, understandable code and help the developer understand each implementation.

## 2. Approved Technology Stack

- HTML5
- Tailwind CSS v4
- Vanilla JavaScript
- Fetch API
- json-server v1 beta
- localStorage for UI preferences only
- Git and GitHub

Do not introduce React, TypeScript, Express, MongoDB, or unnecessary libraries.

## 3. Project Structure

- `index.html`: Main HTML page.
- `src/app.js`: Application JavaScript.
- `src/input.css`: Tailwind CSS input file.
- `assets/css/output.css`: Generated Tailwind CSS.
- `db.json`: json-server database.
- `docs/`: Project documentation.
- `AGENTS.md`: Instructions for AI coding tools.

Do not change the folder structure without approval.

## 4. Approved Features

- Add, display, edit, and delete books.
- Filter books by reading status.
- Search by title and author.
- Book details: description and publication year.
- Reading progress from 0% to 100%.
- Statistics: total books, status counts, average rating of finished books.
- Sort by highest rating first and save sorting preference.
- Loading and API error states.
- Delete confirmation dialog.
- Dark mode toggle; theme persistence is not implemented.
- Grid/list view controls are not part of the current interface; do not reintroduce them without approval.
- Toast notifications.
- Helpful empty states.
- Clear search and filters.

Do not add features outside this scope without approval.

## 5. Data Model

Each book should contain:

- `id`
- `title`
- `author`
- `status`: `to-read`, `reading`, or `finished`
- `rating`: integer from 1 to 5
- `description`: optional string
- `publicationYear`: optional number
- `progress`: integer from 0 to 100

Use the approved progress rules:

- To Read: automatically 0%.
- Reading: user can update progress.
- Finished: automatically 100%.

Do not change the database structure without approval.

## 6. Design Guidelines

Use a cozy, modern, minimal reading-app design.

Approved palette:

- Warm ivory: `#F5E8DF`
- Soft peach: `#F8DCC7`
- Dusty pink: `#EBCBD0`
- Lavender: `#D9CBEA`
- Deep navy: `#30345F`
- Muted purple: `#77718B`
- White: `#FFFFFF`

Use a compact top navigation without a permanent sidebar.

Keep the bookshelf as the main focus. Make the interface responsive and uncluttered.

Dark mode should use coordinated dark navy and muted purple colors with pastel accents.

Do not copy another product's exact branding or assets.

## 7. Coding Rules

- Write beginner-friendly, readable code.
- Use semantic HTML.
- Use Tailwind utility classes for styling.
- Do not introduce a separate normal CSS styling system.
- Use Vanilla JavaScript only.
- Use Fetch API for backend requests.
- Use localStorage only for UI preferences.
- Use `textContent` for untrusted text instead of unsafe HTML insertion.
- Validate and trim user input.
- Handle loading states and API failures.
- Avoid unnecessary dependencies.
- Do not overwrite existing work without inspecting it first.

## 8. Development Workflow

Follow this workflow for every task:

1. Inspect relevant files.
2. Explain the task and identify assumptions.
3. Present a short implementation plan.
4. Wait for approval before coding.
5. Implement only the approved task.
6. Show the complete diff.
7. Explain important code changes.
8. Provide testing steps.
9. Report actual test results without inventing them.
10. Update relevant documentation when appropriate.

Never implement multiple unrelated features in one step.

## 9. Git Rules

- Never commit directly to `main`.
- Use feature branches.
- Review changes before committing.
- Use meaningful commit messages.
- Use pull requests for merging.
- Do not push or merge without approval.

## 10. Security and Safety

- Never request or expose passwords, API keys, SSH keys, or `.env` contents.
- Do not introduce secrets into source code.
- Do not run destructive commands without approval.
- Do not change unrelated files.
- Treat json-server as a learning backend, not a production-secure API.

## 11. Communication

Explain technical concepts in simple English.

The developer is a beginner and wants to understand the code rather than blindly accept generated code.

Do not skip steps or assume approval.

## Final Rule

When instructions are unclear, stop and ask one question rather than making major assumptions.

## PROJECT DOCUMENTATION RULE — PROJECT-SUMMARY.md

Before starting a new feature or modifying existing functionality, read the root `PROJECT-SUMMARY.md` and use it to understand what has already been implemented.

After successfully implementing and testing functionality, update `PROJECT-SUMMARY.md` automatically. Do not ask whether the summary should be updated. Do not wait for the developer to repeat this instruction.

For each functionality, document its name, purpose, what users can do, how it works in simple English, important files and JavaScript functions, relevant API endpoints and data changes, validation and error handling, and the tests actually performed with their results.

Maintain the project overview and technology stack, implemented and pending functionality, current capabilities, known issues, important technical decisions, and feature implementation history. Update existing sections instead of creating duplicate summaries, and preserve earlier feature history.

Use simple English suitable for a beginner explaining the project. Do not copy source files into the summary, include secrets or `.env` contents, or describe functionality as verified unless relevant tests actually passed. Clearly label functionality that is implemented but only partially tested or still pending verification.

If implementation or testing is incomplete, record its actual status when useful and do not mark it complete. Documentation updates do not require separate approval when they are part of an authorized implementation task.
