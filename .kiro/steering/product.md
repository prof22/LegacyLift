---
inclusion: always
---

# Product steering — LegacyLift

LegacyLift turns spreadsheet data into safe, metadata-driven business applications.

## Product principles
- Demonstrate a complete working journey, not a collection of disconnected screens.
- The primary value is transforming imported data into a usable CRUD workspace.
- Make the interface understandable to non-technical small-business operators.
- Be honest about what is inferred; users must review and confirm the schema.
- Use real persisted data for every metric; never fabricate dashboard numbers.
- Keep the MVP focused. Do not add billing, complex permissions, multi-table joins or arbitrary code generation.

## Terminology
- "Import" means reading a CSV/XLSX file.
- "Schema" means the field definitions the user reviews.
- "Workspace" means the generated records application.
- "Generate application" means create a metadata-driven workspace using trusted UI components, not generate executable code.

## UX principles
- Explain each step in plain language.
- Show progress: Upload → Review data → Configure fields → Generate workspace.
- Provide helpful validation and recovery messages.
- Use a professional B2B SaaS visual style with a unified `#1e4631` classic emerald/slate palette; no novelty Halloween UI.
- Always include empty, loading, success and error states.
- Support sector-specific workflows (School Results vs. School Tuition, Small Business Inventory & Sales, Cooperative Credit/Debit & AGM Audit, Healthcare Ward Operations) without mixing unrelated schemas.
