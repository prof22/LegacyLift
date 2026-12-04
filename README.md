# LegacyLift

**Turn static Excel and CSV spreadsheets into structured, auditable, multi-view business applications in seconds.**

---

## The Problem

Many small businesses, schools, hospitals, hotels, and local organisations still run critical daily operations on Excel and CSV spreadsheets—customer records, inventory ledgers, patient rosters, tuition trackers, and room bookings.

While spreadsheets are easy to start with, they break down as teams grow:
- **No schema guardrails:** Anyone can type text into a numeric or date column and silently break formulas.
- **No accountability:** Static files have no cell-level audit trail of who changed what and when.
- **No workflow views:** Managing statuses in flat rows is tedious compared to Kanban boards or live dashboards.
- **Error-prone reporting:** Duplicate rows, missing values, and manual pivot tables waste hours every week.

Custom software solves these problems, but building dedicated applications from scratch is expensive and slow.

---

## Our Solution

**LegacyLift** bridges the gap between familiar spreadsheets and full business management software.

Upload any `.xlsx` or `.csv` file (or launch a 1-click industry template), and LegacyLift automatically:
1. **Analyses** column headers, infers data types (`text`, `number`, `currency`, `date`, `email`, `boolean`), and flags data-quality warnings.
2. **Reviews** the schema with you so you can refine field names, types, required flags, and relationships.
3. **Generates** a dedicated, metadata-driven workspace with **Grid**, **Kanban**, **Analytics**, **Audit Trail**, and **Printable Executive Report** views.

---

## What You Can Do in Excel vs. What LegacyLift Unlocks

| Capability | Static Excel / CSV | LegacyLift |
| :--- | :--- | :--- |
| **Inline Cell Editing** | Manual, unvalidated | Click-to-edit inline cells with strict schema type validation |
| **Column Aggregations** | Manual `=SUM()` / `=AVERAGE()` formulas | Automatic live `SUM`, `AVG`, `MIN`, `MAX` footer for numeric & currency columns |
| **Search, Sort & Filter** | Basic sheet filters | Server-side search-as-you-type, multi-column sort, exact-value filter, & saved column views |
| **Kanban Workflow Board** | Not supported | **1-click Kanban board** grouped by any status/category column with instant card moves |
| **Data Health & Quality** | Manual inspection | Automated **Data Health Score (0–100%)**, completeness meter, & **1-click duplicate removal** |
| **Analytics & Charts** | Complex PivotTables | Auto-generated **distribution bar charts** & numeric KPI cards |
| **Audit Trail** | None across users | **Full cell-level Audit Trail** logging every create, inline edit, delete, import, & schema change |
| **Schema Evolution** | Risky manual column inserts | Add new typed fields post-import without breaking existing records |
| **Executive Reporting** | Raw grid printouts | Dedicated **Print / PDF-ready Executive Report** with KPIs and formatted tables |
| **Safe Export & Append** | Risk of CSV formula injection | Formula-safe CSV export & schema-validated incremental CSV append |

---

## Key Features

- **Redesigned Classic Executive Dashboard:**
  - KPI cards for Active Workspaces, Managed Records, Average Data Health Score, and Audit Events Logged.
  - **Quick-Start Industry Templates** (Retail Inventory, Hospital Ward Roster, School Tuition Ledger, Hotel Bookings) for instant 1-click demos.
  - Active Workspaces table with live Data Health progress bars and direct links to Data Views and Executive Reports.
  - Record Volume distribution chart and a tabbed **Live Audit Trail / Recent Imports** feed.
- **4-Mode Workspace Studio:**
  1. **Spreadsheet Grid:** Inline cell editing, live `fx` aggregation footer (`SUM`, `AVG`, `MIN`, `MAX`), search, filter, sort, column picker, bulk delete, CSV append, and CSV export.
  2. **Kanban Board:** Group records by any categorical field and move cards across stages with automatic audit logging.
  3. **Analytics & Health:** Data Health Score, completeness percentage, missing cell count, 1-click deduplication, numeric summaries, and categorical distribution charts.
  4. **Audit Trail:** Complete chronological history of record and schema changes with user attribution.
- **Printable Executive Reports:** Clean, print-optimized summary view (`Print / Save as PDF`) per workspace.
- **Post-Import Schema Evolution:** Add new typed fields to any existing workspace at any time.

---

## How It Works

1. **Upload:** Import an Excel (`.xlsx`) or CSV (`.csv`) file—or launch one of the 4 built-in industry templates.
2. **Analyse:** LegacyLift inspects headers, infers column types, detects candidate relationships, and flags blank/duplicate headers or quality issues.
3. **Review:** Preview rows and customise field labels, data types, required rules, and display columns.
4. **Generate:** Create a structured, isolated workspace owned by your account.
5. **Manage:** Operate on your data using Grid, Kanban, Analytics, Audit Trail, and Executive Reports.

---

## Tech Stack

- **Backend:** PHP 8.2+, Laravel 12, Inertia.js (`inertiajs/inertia-laravel`), `box/spout` (streaming `.xlsx`/`.csv` parsing)
- **Frontend:** React 18, TypeScript, Tailwind CSS, Vite
- **Database:** SQLite (default local) / MySQL / PostgreSQL via Laravel Eloquent & migrations
- **Testing:** PHPUnit 11 (40 feature & unit tests, 227 assertions)

---

## Built with Kiro

Kiro is central to LegacyLift's development process. Using **spec-driven development**, product ideas are translated systematically into requirements, architecture, implementation tasks, and security expectations. Kiro's steering files keep technical and UI decisions consistent across the codebase, enabling an incremental, verified engineering workflow rather than one-off prompt generation.

---

## Local Setup & Installation

### Prerequisites
- PHP `^8.2` with `pdo_sqlite` (or MySQL/PostgreSQL), `mbstring`, `xml`, `zip`
- Composer
- Node.js `>= 18` and npm

### Quick Start

```bash
# 1. Install PHP & JS dependencies, create .env, generate key, run migrations, and build assets
composer run setup

# 2. Start the development server (Laravel + Queue + Vite)
composer run dev
```

Or run manually step by step:

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
npm install
npm run build
php artisan serve
```

Then visit `http://127.0.0.1:8000`, register an account, and either upload a `.csv`/`.xlsx` file or click **Launch** on any Quick-Start Industry Template on the Dashboard.

---

## Running Tests

```bash
php artisan test
```

All 40 tests (227 assertions) cover authentication, ownership isolation, `.csv`/`.xlsx` parsing, schema inference, inline cell editing & validation, audit logging, duplicate detection & 1-click deduplication, schema evolution, executive reports, and safe CSV export.

---

## License

This project is open-sourced under the [MIT License](https://opensource.org/licenses/MIT).
