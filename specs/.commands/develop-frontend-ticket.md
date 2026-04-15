# Develop frontend ticket

Implement a frontend ticket for **LTI ATS** in **`frontend/`** (Create React App).

# Input

`$ARGUMENTS` — ticket id, issue link, optional **Figma URL**, and/or path to `specs/changes/*_frontend.md`.

# Rules

1. Read the ticket and/or plan in `specs/changes/`. If a **Figma URL** is provided, use it as the visual reference; if not, follow the written spec and existing UI patterns in the repo.
2. Follow `specs/.agents/rules/frontend-standards.mdc` and `specs/.agents/frontend-developer.md`.
3. **Branch**: from **`main`** (`git pull origin main` → `git checkout -b feature/[id]-slug`). Use the **shared branch** for **coupled** backend+frontend features.
4. Call the API hacia **`/api/v1/...`** (URL base segun `REACT_APP_*` o proxy de desarrollo); handle loading and errors; **Spanish** user-visible strings.
5. Run lint/test/build for the frontend from **`frontend/`** (`npm` segun `package.json`).
6. Update **`docs/`** if user-facing flows documented there change.
7. Stage only ticket-related files; **commit message in English**; push; **PR to `main`** via **`gh`**.
8. **CI** must be green when workflows exist.

# Optional: feedback on rules

If the user gives process feedback, propose updates to `specs/.agents/rules/frontend-standards.mdc` **only after explicit approval** (same spirit as the previous Figma-focused version).

# Deliverables

- UI implementation + tests if applicable.
- PR link for review.
