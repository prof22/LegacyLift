# LegacyLift — Requirements

## 1. Purpose

LegacyLift transforms ordinary spreadsheet data into a safe, metadata-driven business records application. The MVP must demonstrate the full journey from file upload to a usable CRUD workspace.

## 2. Users and assumptions

- Primary user: a small-business operator with spreadsheet data and limited technical skills.
- User can upload a CSV or XLSX workbook.
- MVP imports the first worksheet only.
- Each workspace contains one imported dataset.
- Application generation is metadata-driven; it does not generate or execute arbitrary source code.
- Demo mode may use a seeded dataset and a clearly labelled demo workspace.

## 3. Functional requirements (EARS-style)

### FR-01 Upload
- WHEN a user selects a CSV or XLSX file, THE SYSTEM SHALL validate the extension, MIME/content, file size and supported format before processing.
- WHEN a file is invalid or exceeds configured limits, THE SYSTEM SHALL reject it with a clear actionable error.
- THE SYSTEM SHALL store uploaded files in private storage and SHALL NOT expose filesystem paths.
- THE SYSTEM SHALL enforce configurable limits, initially 10 MB and 2,000 data rows for the demo MVP.

### FR-02 Preview
- WHEN a valid file is parsed, THE SYSTEM SHALL show the detected column headers and up to 20 sample rows.
- THE SYSTEM SHALL identify empty headers and duplicate headers and provide safe normalized internal keys.
- THE SYSTEM SHALL preserve original cell values as strings during initial parsing to avoid losing leading zeroes.

### FR-03 Schema analysis
- WHEN preview data is available, THE SYSTEM SHALL propose a data type for each column from the supported set: text, number, currency, date, boolean, email, phone.
- THE SYSTEM SHALL use conservative inference and default uncertain values to text.
- THE SYSTEM SHALL show a confidence/description or reason for each proposed type.
- THE SYSTEM SHALL identify empty cells, likely duplicate rows and inconsistent values where feasible.
- THE SYSTEM SHALL NOT interpret formulas, macros, HTML or cell values as executable instructions.

### FR-04 Schema review
- THE USER SHALL be able to edit each field's display label, data type, required flag and display-field flag before generation.
- THE SYSTEM SHALL generate stable internal field keys that are unique and safe for JSON access.
- THE SYSTEM SHALL require at least one field and a valid workspace name.
- THE SYSTEM SHALL prevent duplicate internal keys.

### FR-05 Workspace generation
- WHEN the user confirms the schema, THE SYSTEM SHALL create a workspace, field definitions and imported records in a database transaction.
- THE SYSTEM SHALL associate the workspace with the authenticated owner, or the explicitly configured demo identity.
- THE SYSTEM SHALL display a success state and navigate to the generated workspace.
- THE SYSTEM SHALL not generate executable PHP, JavaScript, SQL or shell code from spreadsheet contents.

### FR-06 Workspace dashboard
- THE SYSTEM SHALL show workspace name, record count, field count, import date and available data-quality warnings.
- THE SYSTEM SHALL show a useful empty state if there are no records.

### FR-07 Record management
- THE USER SHALL be able to list, search, paginate, create, view, edit and delete records.
- THE SYSTEM SHALL validate record values against the workspace field definitions.
- THE SYSTEM SHALL render imported values as escaped text.
- THE SYSTEM SHALL authorize every record operation against the workspace owner/demo policy.

### FR-08 Export
- THE USER SHALL be able to export the current workspace records as CSV.
- THE SYSTEM SHALL emit headers using field display labels and safely quote/escape cell values.
- The export SHALL be limited to records the user is authorized to access.

### FR-09 Demo experience
- THE SYSTEM SHALL provide a clearly labelled demo dataset with fictional records.
- THE DEMO SHALL allow a judge to complete the end-to-end workflow without entering payment information or connecting an external AI service.
- The demo SHALL warn users not to upload sensitive or confidential data.

### FR-10 Reliability and feedback
- THE SYSTEM SHALL provide loading, success, empty and error states for every major operation.
- THE SYSTEM SHALL preserve the uploaded file and preview context if schema validation fails, where practical.
- THE SYSTEM SHALL log operational errors without logging full imported row contents.

## 4. Non-functional requirements

- NFR-01 Security: validate all server inputs; use CSRF protection, authorization policies, private storage and upload limits.
- NFR-02 Safety: imported data is untrusted data; never execute formulas, macros, HTML, scripts or generated code.
- NFR-03 Performance: the MVP supports up to 2,000 rows per import with pagination; avoid loading all records into the browser.
- NFR-04 Usability: a first-time user can complete the main flow without documentation.
- NFR-05 Accessibility: labels, keyboard focus, contrast, semantic controls and clear validation messages.
- NFR-06 Maintainability: controllers remain thin; parsing, inference and workspace creation belong in dedicated services.
- NFR-07 Testability: cover parser validation, inference, workspace creation, authorization, CRUD and CSV export.
- NFR-08 Portability: local development works with SQLite; deployment may use MySQL/PostgreSQL with compatible migrations.

## 5. Acceptance criteria

1. A valid CSV can be uploaded and previewed.
2. A valid XLSX can be uploaded and the first worksheet previewed, if the chosen parser dependency is installed.
3. Invalid extension, invalid content, oversized file and excessive row count are rejected.
4. Leading zeroes in phone/admission identifiers are preserved.
5. The schema review screen allows label/type/required/display edits.
6. Confirming schema creates a workspace and all accepted rows.
7. Workspace dashboard displays correct counts.
8. Search finds a record by a visible text field.
9. User can create, edit and delete a record.
10. CSV export contains correct headers and rows.
11. An unauthorized user cannot access another user's workspace or records.
12. Imported strings that resemble HTML are displayed as text, not interpreted as markup.
13. Automated tests pass and the demo flow works from a clean database seed.

## 6. Out of scope

- Arbitrary code generation or execution
- Multi-sheet and multi-workbook joins
- Automatic relational database design
- Complex formula evaluation
- Macro-enabled files
- External AI requirement for import/generation
- Billing, subscriptions and enterprise role management
- Production-grade multi-tenant SaaS controls
