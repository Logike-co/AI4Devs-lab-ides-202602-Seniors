# Develop backend ticket

Implement a backend ticket for **LTI ATS** in **`backend/`** (Express).

# Input

`$ARGUMENTS` — ticket id, link to issue, or path to `specs/changes/*_backend.md` plan.

# Rules

1. Understand the problem from the ticket and/or the plan in `specs/changes/`.
2. Search the codebase under **`backend/`**; respect `specs/.agents/rules/architecture-standards.mdc`.
3. **Branch**: from latest **`main`** — `git pull origin main` → `git checkout -b feature/[id]-slug`. For a **coupled** feature, use the **same branch** as frontend.
4. Implement with **TDD** where practical; run **`npm`** lint/test/build from **`backend/`** (see `package.json`).
5. Update **`docs/`** when behaviour, data model, or API contract changes (see `specs/.commands/update-docs.md`).
6. Stage only files belonging to this ticket; **commit message in English** (Conventional Commits).
7. Push and open a **PR to `main`** with **`gh`**. Title/description should reference the ticket id.
8. Ensure **CI** passes when `.github/workflows/` exist in the repository.

# Deliverables

- Code + tests + doc updates as needed.
- PR link reported to the user.
