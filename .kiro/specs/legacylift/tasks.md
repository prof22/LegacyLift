# LegacyLift — Implementation Tasks

Execute in order. Mark each checkbox only after the feature is implemented and verified.

## Phase 0 — Foundation (P0)
- [x] 0.1 Create a brand-new Laravel project using the current React + TypeScript + Inertia starter kit.
- [x] 0.2 Configure SQLite and verify migrations.
- [x] 0.3 Copy `.kiro/` into the repository root; confirm it is tracked by Git.
- [x] 0.4 Inspect starter-kit conventions and document actual frontend/backend paths before adding files.
- [x] 0.5 Set up app shell, navigation, typography, buttons, cards, tables and flash messages.
- [x] 0.6 Add a public landing page explaining the spreadsheet-to-application workflow.

## Phase 1 — Domain and persistence (P0)
- [x] 1.1 Create migrations/models for workspaces, workspace_fields, workspace_records and imports.
- [x] 1.2 Add relationships, casts, indexes and safe delete behavior.
- [x] 1.3 Add WorkspacePolicy and record authorization checks.
- [x] 1.4 Add feature tests for ownership and unauthorized access.

## Phase 2 — Import and preview (P0)
- [x] 2.1 Implement upload Form Request with 10 MB and supported-format limits.
- [x] 2.2 Implement CSV parsing first; preserve all source values as strings.
- [x] 2.3 Add XLSX first-sheet parsing using a compatible maintained package if installation succeeds.
- [x] 2.4 Normalize blank/duplicate headers into safe unique keys.
- [x] 2.5 Enforce 2,000-row limit and return actionable errors.
- [x] 2.6 Implement preview response with first 20 rows.
- [x] 2.7 Build upload and preview React pages.
- [x] 2.8 Test malformed files, unsupported extensions, empty files, oversized files and leading zeroes.

## Phase 3 — Schema analysis/review (P0)
- [x] 3.1 Implement conservative ColumnInferenceService.
- [x] 3.2 Implement DataQualityAnalyzer for empty cells, duplicate rows and inconsistent values.
- [x] 3.3 Build editable field mapping table: label, type, required, display field.
- [x] 3.4 Validate unique keys and supported data types server-side.
- [x] 3.5 Test inference edge cases and schema validation.

## Phase 4 — Workspace generation (P0)
- [x] 4.1 Implement WorkspaceGenerator using a database transaction.
- [x] 4.2 Persist workspace metadata, field definitions and imported records.
- [x] 4.3 Ensure source values remain safe and preserve identifiers.
- [x] 4.4 Navigate to generated workspace and show a success message.
- [x] 4.5 Test rollback on failure and correct record/field counts.

## Phase 5 — Generated application experience (P0)
- [x] 5.1 Build workspace dashboard with real record/field counts and quality warnings.
- [x] 5.2 Build paginated records table using workspace field metadata.
- [x] 5.3 Add server-side search across safe text representations of record values.
- [x] 5.4 Build dynamic create/edit form from field definitions.
- [x] 5.5 Add delete confirmation and authorization.
- [x] 5.6 Add CSV export with safe headers and formula-leading value mitigation.
- [x] 5.7 Test CRUD, search, pagination, export and access control.

## Phase 6 — Demo and polish (P0)
- [x] 6.1 Create sector-separated demo templates (School Results, School Tuition, Business Inventory, Business Sales, Cooperative AGM, Healthcare).
- [x] 6.2 Seed one-click demo workspace templates on Dashboard & Import pages.
- [x] 6.3 Add empty/loading/error/success states and responsive polish.
- [x] 6.4 Add a privacy warning not to upload sensitive data to the public demo.
- [x] 6.5 Run full automated test suite and fix failures.
- [x] 6.6 Verify clean install, migrate, seed and demo flow.

## Phase 7 — Competition packaging (P0)
- [x] 7.1 Write README with problem, solution, architecture, setup, and Excel vs. LegacyLift comparison.
- [x] 7.2 Add an open-source licence (MIT unless another licence is intentionally selected).
- [x] 7.3 Ensure `.kiro/` is committed and not ignored.
- [ ] 7.4 Push public GitHub repository.
- [ ] 7.5 Deploy public HTTPS demo and verify judge access.
- [ ] 7.6 Record a public YouTube demo under 3 minutes.
- [ ] 7.7 Complete Devpost description, category and Kiro usage write-up.
- [ ] 7.8 Publish required social post beginning exactly with `#KiroweenHackathon26` and include its URL in Devpost.
- [ ] 7.9 Submit before 2:00 PM Pacific / 10:00 PM UTC / 11:00 PM WAT on Dec 4, 2026.

## Phase 8 — Stretch & Advanced Capabilities (Implemented)
- [x] 8.1 Classic Executive Dashboard redesign with Data Health, Record Distribution, and Audit Trail.
- [x] 8.2 Inline cell editing, live `fx` aggregations (`SUM`/`AVG`/`MIN`/`MAX`), Saved Views, Batch Update, and Row Cloning.
- [x] 8.3 Kanban Board view, Data Analysis & Graphs (SVG Donut, Top-N Leaderboard, 2D Pivot Matrix), and 1-click Deduplication.
- [x] 8.4 Printable Executive Reports, Typed JSON Export, and Post-Import Schema Evolution.
- [x] 8.5 Domain & Formula Studio: Safe `FormulaEvaluator` for custom School result/grading patterns, Business stock alerts, Cooperative Credit/Debit & AGM summaries, and Healthcare ward triage.
