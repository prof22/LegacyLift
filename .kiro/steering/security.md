---
inclusion: always
---

# Security steering — LegacyLift

- Uploaded files and all spreadsheet values are untrusted.
- Validate file extension, MIME/content, size and parser limits server-side.
- Store uploads on private storage; never expose raw filesystem paths.
- Never execute macros, formulas, HTML, JavaScript, SQL, shell commands or generated source from imported content.
- Never render imported cell content as HTML.
- Normalize and validate internal field keys; do not use arbitrary header strings as dynamic code/property paths.
- Authorize every workspace, import and record operation.
- Apply CSRF protection, request validation and import rate limiting.
- Avoid logging imported row contents or personally identifying data.
- Escape CSV exports and mitigate spreadsheet formula injection for values beginning with `=`, `+`, `-` or `@`.
- Use fictional demo data only and display a warning against uploading sensitive information to the public demo.
- Do not introduce secrets or API keys into source control.
