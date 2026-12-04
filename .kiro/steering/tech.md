---
inclusion: always
---

# Technical steering — LegacyLift

## Stack
- Laravel backend
- React + TypeScript frontend
- Inertia.js for server-driven page navigation
- SQLite for local MVP; migrations should remain compatible with MySQL/PostgreSQL
- Use the actual starter-kit structure discovered in this repository.

## Backend rules
- Keep controllers thin.
- Use Form Requests for validation and Policies for authorization.
- Put import parsing, inference, data-quality analysis, workspace generation, record operations and export in dedicated services.
- Use database transactions for workspace generation.
- Use Eloquent relationships and explicit casts.
- Prefer named routes and route model binding.
- Never trust client-provided ownership, file paths, inferred types or internal field keys.
- Add feature tests for important business behavior.

## Frontend rules
- TypeScript strictness should be preserved; avoid `any`.
- Reuse the installed starter-kit components and styling system.
- Use typed Inertia props and form helpers consistently with the starter kit.
- Keep reusable components small and focused.
- Render imported values as text; never use `dangerouslySetInnerHTML`.
- Use server-side pagination/search for record lists.

## Data rules
- Treat all imported cells and headers as untrusted input.
- Preserve source values as strings until schema confirmation.
- Preserve leading zeroes in phone numbers and identifiers.
- Use safe generated internal keys; keep display labels separately.
- Never execute formulas, macros, scripts or generated code.
- Limit imports to configured file size and row count.

## Change discipline
- Inspect nearby files before creating or editing.
- Follow existing project conventions rather than imposing a new architecture.
- Make the smallest coherent change for each task.
- Run targeted tests after backend changes and frontend type/lint checks after UI changes.
- Do not claim a task is complete unless the relevant checks were run.
