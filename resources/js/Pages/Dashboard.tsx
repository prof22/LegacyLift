import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import EmptyState from '@/Components/EmptyState';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

interface DashboardProps {
    stats: {
        total_workspaces: number;
        archived_workspaces: number;
        total_records: number;
        total_imports: number;
        completed_imports: number;
        avg_health_score: number;
        total_activity_events: number;
    };
    recentWorkspaces: Array<{
        id: number;
        name: string;
        description: string | null;
        source_filename: string | null;
        domain?: string;
        record_count: number;
        field_count: number;
        health_score: number;
        completeness_pct: number;
        duplicate_count: number;
        created_at: string;
        updated_at: string;
    }>;
    workspaceDistribution: Array<{
        id: number;
        name: string;
        record_count: number;
        health_score: number;
    }>;
    recentImports: Array<{
        id: number;
        original_filename: string;
        status: string;
        row_count: number;
        created_at: string;
        has_workspace: boolean;
        workspace_id: number | null;
    }>;
    recentActivity: Array<{
        id: number;
        workspace_id: number;
        workspace_name: string;
        action: string;
        summary: string;
        user_name: string;
        created_at: string;
    }>;
    sampleTemplates: Array<{
        id: string;
        name: string;
        category: string;
        type?: string;
        description: string;
        rows: number;
        fields: number;
    }>;
}

function KpiIcon({ kind }: { kind: string }) {
    const paths: Record<string, string> = {
        workspaces:
            'M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9ZM3.5 7.8 12 12l8.5-4.2M12 12v8.5',
        records: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
        health: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
        audit: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    };

    return (
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#eef5f0] text-[#1e4631]">
            <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d={paths[kind]} />
            </svg>
        </span>
    );
}

export default function Dashboard({
    stats,
    recentWorkspaces,
    workspaceDistribution,
    recentImports,
    recentActivity,
    sampleTemplates,
}: DashboardProps) {
    const [feedTab, setFeedTab] = useState<'activity' | 'imports'>('activity');
    const [selectedSector, setSelectedSector] = useState<string>('All');
    const sectors = ['All', 'School', 'Small Business', 'Cooperative', 'Healthcare', 'Hospitality', 'Real Estate'];
    const filteredTemplates =
        selectedSector === 'All'
            ? sampleTemplates
            : sampleTemplates.filter((t) => t.category === selectedSector);

    const maxRecordCount = Math.max(
        1,
        ...workspaceDistribution.map((w) => w.record_count)
    );

    const launchSample = (templateId: string) => {
        router.post(route('imports.sample', templateId));
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-sm font-semibold text-slate-800">
                    Dashboard
                </h2>
            }
        >
            <Head title="Dashboard — LegacyLift" />

            <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-7 sm:px-6 lg:px-8">
                {/* Classic Executive Header */}
                <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="inline-block h-2 w-2 rounded-full bg-[#1e4631]" />
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#1e4631]">
                                LegacyLift Operations Center
                            </span>
                        </div>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                            Spreadsheet-to-Application Overview
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Manage structured workspaces, monitor data health,
                            and track every record change in one place.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <Link
                            href={route('workspaces.index')}
                            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                        >
                            All Workspaces
                        </Link>
                        <PrimaryButton
                            as="a"
                            href={route('imports.create')}
                            className="bg-[#1e4631] hover:bg-[#163625]"
                        >
                            + Import Spreadsheet
                        </PrimaryButton>
                    </div>
                </section>

                {/* 4 Classic KPI Cards */}
                <section
                    aria-label="Key metrics"
                    className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
                >
                    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Active Workspaces
                            </p>
                            <KpiIcon kind="workspaces" />
                        </div>
                        <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
                            {stats.total_workspaces}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            {stats.archived_workspaces} archived ·{' '}
                            {stats.completed_imports} completed imports
                        </p>
                    </article>

                    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Managed Records
                            </p>
                            <KpiIcon kind="records" />
                        </div>
                        <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
                            {stats.total_records.toLocaleString()}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Validated &amp; searchable across apps
                        </p>
                    </article>

                    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Avg. Data Health
                            </p>
                            <KpiIcon kind="health" />
                        </div>
                        <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
                            {stats.avg_health_score}%
                        </p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                                className="h-full rounded-full bg-[#1e4631]"
                                style={{
                                    width: `${stats.avg_health_score}%`,
                                }}
                            />
                        </div>
                    </article>

                    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Audit Events Logged
                            </p>
                            <KpiIcon kind="audit" />
                        </div>
                        <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
                            {stats.total_activity_events.toLocaleString()}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Full cell-level change accountability
                        </p>
                    </article>
                </section>

                {/* 1-Click Sample Workspaces */}
                {sampleTemplates.length > 0 && (
                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                                    Quick-Start Industry Templates
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Choose your sector and workspace type (e.g. School Results vs. School Tuition Fee) to launch in one click.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {sectors.map((sec) => (
                                    <button
                                        key={sec}
                                        type="button"
                                        onClick={() => setSelectedSector(sec)}
                                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                            selectedSector === sec
                                                ? 'bg-[#1e4631] text-white'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        {sec}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredTemplates.map((tpl) => (
                                <div
                                    key={tpl.id}
                                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-[#1e4631]/40 hover:bg-white"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1e4631]">
                                                {tpl.category}
                                            </span>
                                            {tpl.type && (
                                                <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                                                    {tpl.type}
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                                            {tpl.name}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            {tpl.rows} rows · {tpl.fields}{' '}
                                            fields
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => launchSample(tpl.id)}
                                        className="shrink-0 rounded-md border border-[#1e4631] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1e4631] transition hover:bg-[#1e4631] hover:text-white"
                                    >
                                        Launch
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Main Two-Column Executive Grid */}
                <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)]">
                    <div className="space-y-6">
                        {/* Active Workspaces Table */}
                        <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                                <div>
                                    <h2 className="text-base font-bold text-slate-900">
                                        Active Workspaces
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        Structured business applications
                                        generated from spreadsheets
                                    </p>
                                </div>
                                <Link
                                    href={route('workspaces.index')}
                                    className="text-xs font-semibold text-[#1e4631] hover:underline"
                                >
                                    View all →
                                </Link>
                            </div>

                            {recentWorkspaces.length === 0 ? (
                                <div className="p-8">
                                    <EmptyState
                                        title="No workspaces yet"
                                        description="Upload a spreadsheet or launch a sample template above to create your first workspace."
                                        actionLabel="Import Spreadsheet"
                                        actionHref={route('imports.create')}
                                    />
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-slate-200">
                                        <thead className="bg-slate-50">
                                            <tr>
                                                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                    Workspace
                                                </th>
                                                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                    Records
                                                </th>
                                                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                    Fields
                                                </th>
                                                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                    Data Health
                                                </th>
                                                <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {recentWorkspaces.map(
                                                (workspace) => (
                                                    <tr
                                                        key={workspace.id}
                                                        className="hover:bg-slate-50"
                                                    >
                                                        <td className="px-5 py-3.5">
                                                            <Link
                                                                href={route(
                                                                    'workspaces.records.index',
                                                                    workspace.id
                                                                )}
                                                                className="font-semibold text-slate-900 hover:text-[#1e4631]"
                                                            >
                                                                {workspace.name}
                                                            </Link>
                                                            {workspace.domain && workspace.domain !== 'general' && (
                                                                <span className="ml-2 rounded bg-[#eef5f0] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#1e4631]">
                                                                    {workspace.domain}
                                                                </span>
                                                            )}
                                                            <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                                                                {workspace.source_filename ||
                                                                    workspace.description ||
                                                                    'Spreadsheet workspace'}
                                                            </p>
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3.5 text-right text-sm font-medium tabular-nums text-slate-700">
                                                            {workspace.record_count.toLocaleString()}
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3.5 text-right text-sm tabular-nums text-slate-600">
                                                            {
                                                                workspace.field_count
                                                            }
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3.5">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                                                                    <div
                                                                        className="h-full rounded-full bg-[#1e4631]"
                                                                        style={{
                                                                            width: `${workspace.health_score}%`,
                                                                        }}
                                                                    />
                                                                </div>
                                                                <span className="text-xs font-semibold tabular-nums text-slate-700">
                                                                    {
                                                                        workspace.health_score
                                                                    }
                                                                    %
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs font-semibold">
                                                            <Link
                                                                href={route(
                                                                    'workspaces.records.index',
                                                                    workspace.id
                                                                )}
                                                                className="text-[#1e4631] hover:underline"
                                                            >
                                                                Open
                                                            </Link>
                                                            <span className="mx-2 text-slate-300">
                                                                |
                                                            </span>
                                                            <Link
                                                                href={route(
                                                                    'workspaces.report',
                                                                    workspace.id
                                                                )}
                                                                className="text-slate-600 hover:text-slate-900 hover:underline"
                                                            >
                                                                Report
                                                            </Link>
                                                        </td>
                                                    </tr>
                                                )
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </article>

                        {/* Records Distribution Chart */}
                        {workspaceDistribution.length > 0 && (
                            <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                                    Record Volume by Workspace
                                </h2>
                                <div className="mt-4 space-y-3">
                                    {workspaceDistribution.map((w) => {
                                        const pct = Math.max(
                                            4,
                                            Math.round(
                                                (w.record_count /
                                                    maxRecordCount) *
                                                    100
                                            )
                                        );
                                        return (
                                            <div key={w.id}>
                                                <div className="flex justify-between text-xs font-medium text-slate-700">
                                                    <span className="truncate pr-4">
                                                        {w.name}
                                                    </span>
                                                    <span className="shrink-0 tabular-nums text-slate-500">
                                                        {w.record_count.toLocaleString()}{' '}
                                                        records
                                                    </span>
                                                </div>
                                                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                                    <div
                                                        className="h-full rounded-full bg-[#1e4631]"
                                                        style={{
                                                            width: `${pct}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </article>
                        )}
                    </div>

                    {/* Right Rail: Audit Trail & Import Activity */}
                    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setFeedTab('activity')}
                                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                                        feedTab === 'activity'
                                            ? 'bg-[#eef5f0] text-[#1e4631]'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Audit Trail
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFeedTab('imports')}
                                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                                        feedTab === 'imports'
                                            ? 'bg-[#eef5f0] text-[#1e4631]'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Imports ({recentImports.length})
                                </button>
                            </div>
                            <Link
                                href={route('imports.create')}
                                className="text-xs font-semibold text-[#1e4631] hover:underline"
                            >
                                + Upload
                            </Link>
                        </div>

                        {feedTab === 'activity' ? (
                            recentActivity.length === 0 ? (
                                <div className="p-8 text-center text-sm text-slate-500">
                                    No audit events yet. Create or edit a record
                                    to track changes.
                                </div>
                            ) : (
                                <ul className="divide-y divide-slate-100">
                                    {recentActivity.map((log) => (
                                        <li
                                            key={log.id}
                                            className="px-5 py-3.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <Link
                                                    href={route(
                                                        'workspaces.records.index',
                                                        log.workspace_id
                                                    )}
                                                    className="truncate text-xs font-semibold text-[#1e4631] hover:underline"
                                                >
                                                    {log.workspace_name}
                                                </Link>
                                                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                                                    {log.action.replace(
                                                        '_',
                                                        ' '
                                                    )}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-700">
                                                {log.summary}
                                            </p>
                                            <p className="mt-1 text-[11px] text-slate-400">
                                                {log.user_name} ·{' '}
                                                {new Date(
                                                    log.created_at
                                                ).toLocaleString()}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            )
                        ) : recentImports.length === 0 ? (
                            <div className="p-6">
                                <EmptyState
                                    title="No imports yet"
                                    description="Your recent uploads will appear here."
                                    actionLabel="Upload a file"
                                    actionHref={route('imports.create')}
                                />
                            </div>
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {recentImports.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex items-center justify-between gap-4 px-5 py-3.5"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-slate-900">
                                                {item.original_filename}
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                {item.row_count.toLocaleString()}{' '}
                                                rows ·{' '}
                                                {new Date(
                                                    item.created_at
                                                ).toLocaleDateString()}
                                            </p>
                                            <div className="mt-1.5">
                                                {item.has_workspace ? (
                                                    <Link
                                                        href={route(
                                                            'workspaces.show',
                                                            item.workspace_id ??
                                                                0
                                                        )}
                                                        className="text-xs font-semibold text-[#1e4631] hover:underline"
                                                    >
                                                        Open workspace →
                                                    </Link>
                                                ) : item.status ===
                                                  'completed' ? (
                                                    <Link
                                                        href={route(
                                                            'imports.schema',
                                                            item.id
                                                        )}
                                                        className="text-xs font-semibold text-[#1e4631] hover:underline"
                                                    >
                                                        Review schema →
                                                    </Link>
                                                ) : null}
                                            </div>
                                        </div>
                                        <span
                                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                item.status === 'completed'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : item.status === 'failed'
                                                      ? 'bg-red-50 text-red-700'
                                                      : 'bg-amber-50 text-amber-700'
                                            }`}
                                        >
                                            {item.status}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </article>
                </section>

                {/* Excel vs LegacyLift Capability Matrix */}
                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                        Why Teams Upgrade from Spreadsheets to LegacyLift
                    </h2>
                    <div className="mt-4 grid gap-6 md:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                            <h3 className="text-sm font-semibold text-slate-900">
                                Familiar Spreadsheet Speed (Made Safer)
                            </h3>
                            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                                <li>
                                    ✓ Click-to-edit inline cells with automatic
                                    type validation
                                </li>
                                <li>
                                    ✓ Live numeric aggregations (SUM, AVG, MIN,
                                    MAX) in table footer
                                </li>
                                <li>
                                    ✓ Instant search, column sorting, filtering,
                                    and saved views
                                </li>
                                <li>
                                    ✓ Formula-safe CSV export and incremental
                                    CSV append
                                </li>
                            </ul>
                        </div>
                        <div className="rounded-lg border border-emerald-200 bg-[#eef5f0]/60 p-4">
                            <h3 className="text-sm font-semibold text-[#1e4631]">
                                Beyond What Excel Can Do
                            </h3>
                            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                                <li>
                                    ★ 1-click Kanban workflow boards &amp;
                                    auto-generated analytics charts
                                </li>
                                <li>
                                    ★ Cell-level Audit Trail logging every
                                    create, edit, and delete
                                </li>
                                <li>
                                    ★ Automated Data Health Score &amp; 1-click
                                    duplicate removal
                                </li>
                                <li>
                                    ★ Printable Executive Reports &amp; live
                                    post-import schema evolution
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
