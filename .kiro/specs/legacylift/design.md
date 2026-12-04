# LegacyLift — Technical Design

## 1. Architecture

Laravel is the application backend and source of truth. React + TypeScript renders the interface through Inertia.js. Imported data is stored as JSON records linked to metadata-defined fields. The UI uses trusted, prebuilt components; uploaded spreadsheet content never becomes executable code.

### Request flow

Browser → Inertia page/action → Laravel route/controller → Form Request + Policy → domain service → database/private storage → Inertia response.

### Domain services

- `SpreadsheetImportService`: validates and parses CSV/XLSX, normalizes headers, returns preview rows.
- `ColumnInferenceService`: infers supported types conservatively and produces warnings.
- `DataQualityAnalyzer`: calculates empty cells, duplicate rows and inconsistent values.
- `WorkspaceGenerator`: transactionally persists workspace, fields and records.
- `WorkspaceRecordService`: validates and manages JSON record payloads.
- `CsvExportService`: streams authorized records as safe CSV.

Controllers should orchestrate only. Keep parsing, inference and persistence logic out of controllers.

## 2. Database design

### workspaces
- id
- user_id nullable only if guest/demo policy requires it
- name
- description nullable
- source_filename nullable
- status (`active`, `processing`, `failed`)
- timestamps

### workspace_fields
- id
- workspace_id FK
- key (safe unique internal key within workspace)
- label
- data_type
- is_required boolean
- is_display boolean
- position integer
- timestamps
- unique(workspace_id, key)

### workspace_records
- id
- workspace_id FK
- data JSON
- timestamps
- index(workspace_id)

### imports
- id
- workspace_id nullable FK
- user_id nullable
- original_filename
- stored_path private
- status
- row_count
- error_count
- warnings JSON nullable
- timestamps

Use cascading deletes where appropriate. Use database transactions when generating a workspace. Avoid a separate SQL column for every imported field in the MVP.

## 3. Import pipeline

1. Validate upload size, extension, MIME and parser support.
2. Store file in private temporary/import storage.
3. Parse first worksheet only.
4. Normalize headers:
   - trim whitespace
   - replace blank headers with `column_N`
   - create safe keys (snake_case)
   - disambiguate duplicates with suffixes
   - preserve original header as display label
5. Read at most configured row limit plus one row to detect overflow.
6. Preserve initial cell values as strings; normalize only after user confirms a field type.
7. Return preview rows, proposed fields and quality summary.
8. On confirmation, persist workspace and records in one transaction.
9. Clean up temporary files according to retention policy.

Never trust the client to submit authoritative inferred schema or ownership IDs; validate and re-check on the server.

## 4. Type inference

Inference is deterministic and rule-based for the MVP.

- Empty column → text.
- Email → email only if a high proportion of non-empty values match.
- Boolean → boolean for consistent true/false, yes/no, 1/0 values.
- Date → date only if values parse consistently with an unambiguous format.
- Number → number only if all non-empty values parse as numeric.
- Currency → optional only when currency formatting is consistent and safely normalized.
- Phone → phone when header suggests phone/mobile/tel or values resemble phone identifiers; preserve as text.
- Otherwise → text.

Do not coerce identifiers or phone numbers into numeric values. Display proposed type with a short explanation and allow manual correction.

## 5. API/routes (web + Inertia)

Prefer named web routes with Inertia responses and standard Laravel validation.

- `GET /` landing page
- `GET /app` dashboard
- `GET /imports/create` upload page
- `POST /imports/preview` validate/parse file and return preview context
- `POST /workspaces` confirm schema and generate workspace
- `GET /workspaces/{workspace}` workspace dashboard
- `GET /workspaces/{workspace}/records` records table/search
- `POST /workspaces/{workspace}/records` create record
- `PUT /workspaces/{workspace}/records/{record}` update record
- `DELETE /workspaces/{workspace}/records/{record}` delete record
- `GET /workspaces/{workspace}/export` CSV export
- `GET /demo` or a seeded demo entry point

Use signed/session-backed temporary import state or a temporary import model; do not trust a client-submitted local file path. Protect all workspace routes with authentication/authorization, except the explicitly scoped public demo.

## 6. Frontend pages/components

Pages:
- `Welcome`
- `Dashboard`
- `Imports/Create`
- `Imports/Preview`
- `Workspaces/Show`
- `Workspaces/Records/Index`
- `Workspaces/Records/Create` or modal
- `Workspaces/Schema`

Reusable components:
- `AppSidebar`
- `Topbar`
- `PageHeader`
- `StatCard`
- `UploadDropzone`
- `SpreadsheetPreview`
- `FieldMappingTable`
- `DataQualitySummary`
- `RecordsTable`
- `DynamicRecordForm`
- `EmptyState`
- `ConfirmDialog`
- `Toast/FlashMessage`

Use the starter kit's existing UI conventions and components where possible. Avoid installing a second component system unless essential.

## 7. UI direction

- Premium, calm, professional B2B SaaS.
- Background: soft slate/near-white; surfaces white; primary text deep navy; primary action cobalt; muted borders.
- Strong hierarchy, generous spacing, readable tables, clear progress indicator.
- No fake analytics. Counts must come from persisted data.
- No spooky visual gimmicks in the application itself.
- Responsive desktop-first with usable mobile layouts.
- Include loading, empty, validation and failure states.

## 8. Security

- Use Form Requests and Policies.
- Keep uploaded files on private disk.
- Validate extension, MIME and content; do not trust filename.
- Enforce 10 MB / 2,000-row limits initially.
- Disable macros/formula evaluation and ignore external workbook links.
- Never render raw cell HTML.
- Use generated keys, never raw headers as object property paths without validation.
- Escape CSV formula-leading values (`=`, `+`, `-`, `@`) when exporting to reduce spreadsheet formula injection risk; document this behavior.
- Rate-limit imports.
- Do not log raw records.
- Add explicit demo data warning and use fictional data only.

## 9. Testing

Backend:
- valid/invalid CSV parser tests
- upload size/extension validation
- duplicate/blank header normalization
- type inference edge cases and leading-zero preservation
- row-limit enforcement
- workspace transaction and field persistence
- record CRUD and field validation
- owner authorization
- CSV escaping/formula-injection mitigation

Frontend:
- schema review editing
- upload/preview states
- record form validation
- search and empty state

End-to-end smoke:
- seed → upload → review → generate → search → create → edit → export.

## 10. Deployment

- Use a public HTTPS URL.
- Configure app key, database, private storage and upload limits.
- Run migrations and seed fictional demo data.
- Ensure queue requirements are avoided or synchronously handled for MVP.
- Test from a fresh browser/incognito session.
- Provide judges with a direct demo path and any test credentials.
