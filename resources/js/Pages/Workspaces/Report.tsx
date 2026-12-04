import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import { Head, Link } from '@inertiajs/react';

type Field = { key: string; label: string; data_type: string };
type RecordRow = { id: number; data: Record<string, string | null> };
type NumericSummary = {
    key: string;
    label: string;
    data_type: string;
    count: number;
    sum: number;
    avg: number;
    min: number;
    max: number;
};
type Distribution = {
    key: string;
    label: string;
    items: { value: string; count: number; pct: number }[];
};

export default function WorkspaceReport({
    workspace,
    fields,
    records,
    analytics,
    generatedAt,
}: {
    workspace: {
        id: number;
        name: string;
        description: string | null;
        source_filename: string | null;
        created_at: string;
        record_count: number;
        field_count: number;
    };
    fields: Field[];
    records: RecordRow[];
    analytics: {
        health_score: number;
        completeness_pct: number;
        duplicate_count: number;
        numeric_summaries: NumericSummary[];
        distributions: Distribution[];
    };
    generatedAt: string;
}) {
    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-sm font-semibold text-slate-800">
                    {workspace.name} — Executive Report
                </h2>
            }
        >
            <Head title={`${workspace.name} — Report`} />

            <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8 print:max-w-none print:px-0 print:py-0">
                <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
                    <Link
                        href={route('workspaces.records.index', workspace.id)}
                        className="text-sm font-medium text-[#1e4631] hover:underline"
                    >
                        ← Back to Workspace Data
                    </Link>
                    <PrimaryButton
                        type="button"
                        onClick={() => window.print()}
                        className="bg-[#1e4631] hover:bg-[#163625]"
                    >
                        Print / Save as PDF
                    </PrimaryButton>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm print:border-0 print:p-0 print:shadow-none">
                    <div className="border-b border-slate-200 pb-6">
                        <p className="text-xs font-semibold uppercase tracking-widest text-[#1e4631]">
                            LegacyLift Executive Summary Report
                        </p>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                            {workspace.name}
                        </h1>
                        <p className="mt-2 text-sm text-slate-600">
                            {workspace.description ||
                                'Structured operational report generated from workspace records.'}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-6 text-xs text-slate-500">
                            <span>
                                Records:{' '}
                                <strong className="text-slate-900">
                                    {workspace.record_count.toLocaleString()}
                                </strong>
                            </span>
                            <span>
                                Fields:{' '}
                                <strong className="text-slate-900">
                                    {workspace.field_count}
                                </strong>
                            </span>
                            <span>
                                Data Health:{' '}
                                <strong className="text-slate-900">
                                    {analytics.health_score}%
                                </strong>
                            </span>
                            {workspace.source_filename && (
                                <span>
                                    Source:{' '}
                                    <strong className="text-slate-900">
                                        {workspace.source_filename}
                                    </strong>
                                </span>
                            )}
                            <span>
                                Generated:{' '}
                                <strong className="text-slate-900">
                                    {new Date(generatedAt).toLocaleString()}
                                </strong>
                            </span>
                        </div>
                    </div>

                    {analytics.numeric_summaries.length > 0 && (
                        <div className="mt-6 border-b border-slate-200 pb-6">
                            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
                                Financial &amp; Numeric Totals
                            </h2>
                            <div className="mt-3 grid gap-4 sm:grid-cols-3">
                                {analytics.numeric_summaries.map((item) => (
                                    <div
                                        key={item.key}
                                        className="rounded-lg border border-slate-200 bg-slate-50 p-4"
                                    >
                                        <p className="text-xs font-medium text-slate-500">
                                            {item.label}
                                        </p>
                                        <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                                            {item.sum.toLocaleString(
                                                undefined,
                                                { maximumFractionDigits: 2 }
                                            )}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Avg {item.avg} · Min {item.min} ·
                                            Max {item.max}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="mt-6">
                        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
                            Records Table (Showing up to 200 rows)
                        </h2>
                        <div className="mt-3 overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-xs">
                                <thead className="bg-slate-50">
                                    <tr>
                                        {fields.map((f) => (
                                            <th
                                                key={f.key}
                                                className="px-3 py-2 text-left font-semibold uppercase tracking-wider text-slate-500"
                                            >
                                                {f.label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {records.map((r) => (
                                        <tr key={r.id}>
                                            {fields.map((f) => (
                                                <td
                                                    key={f.key}
                                                    className="whitespace-nowrap px-3 py-2 text-slate-700"
                                                >
                                                    {r.data[f.key] ?? '—'}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
