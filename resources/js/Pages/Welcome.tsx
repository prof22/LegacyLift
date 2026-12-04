import ApplicationLogo from '@/Components/ApplicationLogo';
import { PageProps } from '@/types';
import { Head, Link } from '@inertiajs/react';

export default function Welcome({
    auth,
}: PageProps<Record<string, never>>) {
    const steps = [
        {
            num: '01',
            title: 'Upload Spreadsheet',
            desc: 'Import any structured Excel (.xlsx) or CSV (.csv) file with leading-zero preservation.',
        },
        {
            num: '02',
            title: 'Analyse & Detect',
            desc: 'Automatic column type inference, relationship hints, and data-quality warnings.',
        },
        {
            num: '03',
            title: 'Review & Customize',
            desc: 'Rename fields, adjust types, set required rules, and enable auto-increment IDs.',
        },
        {
            num: '04',
            title: 'Generate & Manage',
            desc: 'Launch an auditable workspace with Grid, Kanban, Graphs, Domain Studio, and Exports.',
        },
    ];

    const excelVsLegacyLift = [
        {
            title: 'Familiar Spreadsheet Speed (Made Safer)',
            items: [
                'Click-to-edit inline cells with strict schema type validation',
                'Automatic live SUM, AVG, MIN, and MAX footer aggregations',
                'Instant search-as-you-type, sorting, filtering, and saved views',
                'Formula-safe CSV export and incremental CSV append',
            ],
        },
        {
            title: 'Beyond What Excel Can Do',
            highlight: true,
            items: [
                '1-click Kanban workflow boards & interactive SVG analytics charts',
                'Cell-level Audit Trail logging every create, edit, and delete',
                'Data Health Score & manual/automatic Duplicate Records Inspector',
                'Domain Studio for School results, Cooperative AGM, Business & more',
            ],
        },
    ];

    const sectors = [
        {
            name: 'School & Education',
            detail: 'Custom CA/Exam result formulas, A–F grading, & tuition fee ledgers.',
        },
        {
            name: 'Small Business',
            detail: 'Inventory valuation, low-stock reorder alerts, & sales ledgers.',
        },
        {
            name: 'Cooperative & Finance',
            detail: 'Credit/Debit reconciliation, audit status, & AGM financial summaries.',
        },
        {
            name: 'Healthcare',
            detail: 'Patient ward rosters, caseload breakdown, & care status triage.',
        },
        {
            name: 'Hospitality',
            detail: 'Room bookings, stay revenue calculation, & check-in tracking.',
        },
        {
            name: 'Real Estate',
            detail: 'Tenant rent rolls, collection rates, & overdue arrears alerts.',
        },
    ];

    return (
        <>
            <Head title="LegacyLift — Turn Spreadsheets Into Business Applications" />
            <div className="min-h-screen bg-slate-50 text-slate-900">
                {/* Classic Top Navigation */}
                <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
                    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                        <Link href="/" className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1e4631] shadow-sm">
                                <ApplicationLogo className="h-5 w-5 text-white" />
                            </span>
                            <span className="text-lg font-bold tracking-tight text-slate-900">
                                LegacyLift
                            </span>
                        </Link>
                        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
                            <a href="#how-it-works" className="hover:text-[#1e4631]">
                                How It Works
                            </a>
                            <a href="#capabilities" className="hover:text-[#1e4631]">
                                Excel vs. LegacyLift
                            </a>
                            <a href="#sectors" className="hover:text-[#1e4631]">
                                Sectors
                            </a>
                        </nav>
                        <div className="flex items-center gap-3">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="rounded-lg bg-[#1e4631] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#163625]"
                                >
                                    Go to Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:text-[#1e4631]"
                                    >
                                        Sign in
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="rounded-lg bg-[#1e4631] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#163625]"
                                    >
                                        Get Started
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Executive Hero */}
                <section className="border-b border-slate-200 bg-white">
                    <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
                        <div className="lg:col-span-7">
                            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-[#eef5f0] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#1e4631]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#1e4631]" />
                                Spreadsheet-to-Application Platform
                            </span>
                            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[52px] lg:leading-[1.1]">
                                Turn Static Spreadsheets Into{' '}
                                <span className="text-[#1e4631]">
                                    Auditable Business Apps
                                </span>
                            </h1>
                            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                                Many small businesses, schools, clinics, and
                                cooperatives still run daily operations on
                                fragile Excel files. LegacyLift analyses your
                                spreadsheet, validates its structure, and
                                generates a structured workspace with Grid,
                                Kanban, Graphs, and full Audit Trails—without
                                writing code.
                            </p>
                            <div className="mt-8 flex flex-wrap items-center gap-3">
                                {auth.user ? (
                                    <Link
                                        href={route('dashboard')}
                                        className="rounded-lg bg-[#1e4631] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#163625]"
                                    >
                                        Open Dashboard →
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={route('register')}
                                            className="rounded-lg bg-[#1e4631] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#163625]"
                                        >
                                            Start Free Workspace →
                                        </Link>
                                        <Link
                                            href={route('login')}
                                            className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                                        >
                                            Sign In
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Classic Product Preview Card */}
                        <div className="lg:col-span-5">
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Generated Workspace Preview
                                    </span>
                                    <span className="rounded-full bg-[#eef5f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#1e4631]">
                                        Health 98%
                                    </span>
                                </div>
                                <div className="mt-4 grid grid-cols-2 gap-3">
                                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                                        <p className="text-[11px] font-medium text-slate-500">
                                            Data Grid
                                        </p>
                                        <p className="mt-1 text-sm font-bold text-slate-900">
                                            Inline Edit + SUM/AVG
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                                        <p className="text-[11px] font-medium text-slate-500">
                                            Workflow
                                        </p>
                                        <p className="mt-1 text-sm font-bold text-slate-900">
                                            1-Click Kanban Board
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                                        <p className="text-[11px] font-medium text-slate-500">
                                            Accountability
                                        </p>
                                        <p className="mt-1 text-sm font-bold text-slate-900">
                                            Cell-Level Audit Trail
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                                        <p className="text-[11px] font-medium text-slate-500">
                                            Intelligence
                                        </p>
                                        <p className="mt-1 text-sm font-bold text-slate-900">
                                            Graphs &amp; Pivot Matrix
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-4 rounded-lg border border-emerald-200 bg-[#eef5f0] px-4 py-3 text-xs text-[#1e4631]">
                                    <strong>Built for real teams:</strong>{' '}
                                    Upload your own <code>.xlsx</code> /{' '}
                                    <code>.csv</code> or launch 8 industry
                                    templates in one click.
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* How It Works */}
                <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                    <div className="max-w-2xl">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1e4631]">
                            Workflow
                        </p>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            From raw spreadsheet to structured software in four
                            steps
                        </h2>
                    </div>
                    <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {steps.map((step) => (
                            <div
                                key={step.num}
                                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                            >
                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef5f0] text-xs font-bold text-[#1e4631]">
                                    {step.num}
                                </span>
                                <h3 className="mt-4 text-base font-bold text-slate-900">
                                    {step.title}
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-slate-600">
                                    {step.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Excel vs LegacyLift */}
                <section id="capabilities" className="border-y border-slate-200 bg-white py-16">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="max-w-2xl">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#1e4631]">
                                Why Upgrade
                            </p>
                            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                Everything you love about Excel—plus what Excel
                                can&apos;t do
                            </h2>
                        </div>
                        <div className="mt-10 grid gap-6 md:grid-cols-2">
                            {excelVsLegacyLift.map((col) => (
                                <div
                                    key={col.title}
                                    className={`rounded-xl border p-6 ${
                                        col.highlight
                                            ? 'border-emerald-200 bg-[#eef5f0]/60'
                                            : 'border-slate-200 bg-slate-50'
                                    }`}
                                >
                                    <h3
                                        className={`text-base font-bold ${
                                            col.highlight
                                                ? 'text-[#1e4631]'
                                                : 'text-slate-900'
                                        }`}
                                    >
                                        {col.title}
                                    </h3>
                                    <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                                        {col.items.map((item) => (
                                            <li
                                                key={item}
                                                className="flex items-start gap-2.5"
                                            >
                                                <span className="mt-0.5 font-bold text-[#1e4631]">
                                                    ✓
                                                </span>
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Industry Sectors */}
                <section id="sectors" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                    <div className="max-w-2xl">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1e4631]">
                            Domain Intelligence
                        </p>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            Tailored toolkits for real-world organisations
                        </h2>
                    </div>
                    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {sectors.map((sec) => (
                            <div
                                key={sec.name}
                                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                            >
                                <h3 className="text-sm font-bold text-slate-900">
                                    {sec.name}
                                </h3>
                                <p className="mt-1.5 text-sm text-slate-600">
                                    {sec.detail}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Classic CTA */}
                <section className="bg-[#1e4631] py-16">
                    <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
                        <h2 className="text-3xl font-bold tracking-tight text-white">
                            Ready to leave static spreadsheets behind?
                        </h2>
                        <p className="mt-3 text-base text-emerald-100">
                            Upload your first Excel or CSV file and generate a
                            structured workspace in seconds.
                        </p>
                        <div className="mt-8 flex justify-center gap-3">
                            <Link
                                href={
                                    auth.user
                                        ? route('dashboard')
                                        : route('register')
                                }
                                className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#1e4631] shadow-sm transition hover:bg-emerald-50"
                            >
                                {auth.user
                                    ? 'Go to Dashboard'
                                    : 'Create Free Account'}
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="border-t border-slate-200 bg-white py-8">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
                        <span>
                            © {new Date().getFullYear()} LegacyLift.
                            Metadata-driven spreadsheet transformation.
                        </span>
                        <span>Built with Kiro spec-driven development</span>
                    </div>
                </footer>
            </div>
        </>
    );
}
