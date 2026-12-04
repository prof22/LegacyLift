import { Link } from '@inertiajs/react';
import { useMemo, useState } from 'react';

type Field = {
    key: string;
    label: string;
    data_type: string;
    is_display: boolean;
};

type RecordRow = {
    id: number;
    data: Record<string, string | null>;
};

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

type DuplicateGroup = {
    label: string;
    count: number;
    records: {
        id: number;
        data: Record<string, string | null>;
        created_at: string | null;
        is_original: boolean;
    }[];
};

type Analytics = {
    health_score: number;
    completeness_pct: number;
    missing_cells: number;
    total_cells: number;
    duplicate_count: number;
    duplicate_record_ids: number[];
    duplicate_groups?: DuplicateGroup[];
    all_duplicate_member_ids?: number[];
    numeric_summaries: NumericSummary[];
    distributions: Distribution[];
    kanban_candidates: string[];
};

const CHART_PALETTE = [
    '#1e4631',
    '#2d6a4f',
    '#40916c',
    '#52b788',
    '#74c69d',
    '#d97706',
    '#0284c7',
    '#64748b',
];

export default function AnalyticsGraphs({
    workspaceId,
    fields,
    records,
    analytics,
    onDeduplicate,
    onDeleteRecord,
}: {
    workspaceId: number;
    fields: Field[];
    records: RecordRow[];
    analytics: Analytics;
    onDeduplicate: () => void;
    onDeleteRecord: (recordId: number) => void;
}) {
    const displayField = fields.find((f) => f.is_display) ?? fields[0];
    const numericFields = fields.filter((f) =>
        ['number', 'currency'].includes(f.data_type)
    );
    const textFields = fields.filter((f) => f.data_type === 'text');

    const [selectedDistKey, setSelectedDistKey] = useState<string>(
        analytics.distributions[0]?.key ?? ''
    );
    const [leaderboardFieldKey, setLeaderboardFieldKey] = useState<string>(
        numericFields[0]?.key ?? ''
    );
    const [pivotRowKey, setPivotRowKey] = useState<string>(
        analytics.kanban_candidates[0] ?? textFields[0]?.key ?? fields[0]?.key ?? ''
    );
    const [pivotColKey, setPivotColKey] = useState<string>(
        analytics.kanban_candidates[1] ?? textFields[1]?.key ?? textFields[0]?.key ?? ''
    );
    const [pivotMetricKey, setPivotMetricKey] = useState<string>('count');

    const formatNumber = (val: number, dataType: string) => {
        if (dataType === 'currency') {
            return val.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            });
        }
        return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
    };

    const activeDistribution = useMemo(() => {
        return (
            analytics.distributions.find((d) => d.key === selectedDistKey) ??
            analytics.distributions[0] ??
            null
        );
    }, [analytics.distributions, selectedDistKey]);

    // SVG Donut segments
    const donutSegments = useMemo(() => {
        if (!activeDistribution) return [];
        const total = activeDistribution.items.reduce(
            (acc, item) => acc + item.count,
            0
        );
        if (total === 0) return [];
        const radius = 54;
        const circumference = 2 * Math.PI * radius;
        let offset = 0;

        return activeDistribution.items.map((item, idx) => {
            const fraction = item.count / total;
            const dash = fraction * circumference;
            const seg = {
                ...item,
                color: CHART_PALETTE[idx % CHART_PALETTE.length],
                dashArray: `${dash} ${circumference - dash}`,
                dashOffset: -offset,
            };
            offset += dash;
            return seg;
        });
    }, [activeDistribution]);

    // Top-N Numeric Leaderboard
    const leaderboard = useMemo(() => {
        if (!leaderboardFieldKey) return { items: [], max: 1 };
        const items = records
            .map((r) => {
                const raw = String(r.data[leaderboardFieldKey] ?? '').replace(
                    /[,$€£\s]/g,
                    ''
                );
                const num = Number(raw);
                return {
                    id: r.id,
                    label: String(
                        r.data[displayField?.key ?? ''] ?? `Record #${r.id}`
                    ),
                    value: Number.isFinite(num) ? num : 0,
                };
            })
            .sort((a, b) => b.value - a.value)
            .slice(0, 8);
        const max = Math.max(1, ...items.map((i) => Math.abs(i.value)));
        return { items, max };
    }, [records, leaderboardFieldKey, displayField]);

    // Interactive Pivot Matrix
    const pivotData = useMemo(() => {
        if (!pivotRowKey || !pivotColKey) {
            return {
                rowKeys: [],
                colKeys: [],
                matrix: {} as Record<string, Record<string, number>>,
            };
        }
        const rowSet = new Set<string>();
        const colSet = new Set<string>();
        const matrix: Record<string, Record<string, number>> = {};

        for (const rec of records) {
            const rVal = String(rec.data[pivotRowKey] ?? '').trim() || '—';
            const cVal = String(rec.data[pivotColKey] ?? '').trim() || '—';
            rowSet.add(rVal);
            colSet.add(cVal);
            if (!matrix[rVal]) matrix[rVal] = {};
            if (pivotMetricKey === 'count') {
                matrix[rVal][cVal] = (matrix[rVal][cVal] ?? 0) + 1;
            } else {
                const raw = String(rec.data[pivotMetricKey] ?? '').replace(
                    /[,$€£\s]/g,
                    ''
                );
                const num = Number(raw);
                matrix[rVal][cVal] =
                    (matrix[rVal][cVal] ?? 0) +
                    (Number.isFinite(num) ? num : 0);
            }
        }
        return {
            rowKeys: Array.from(rowSet).slice(0, 12),
            colKeys: Array.from(colSet).slice(0, 8),
            matrix,
        };
    }, [records, pivotRowKey, pivotColKey, pivotMetricKey]);

    return (
        <section className="space-y-6">
            {/* Top Health & Quality Row */}
            <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Overall Data Health
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {analytics.health_score}%
                    </p>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                            className="h-full rounded-full bg-[#1e4631]"
                            style={{ width: `${analytics.health_score}%` }}
                        />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                        {analytics.completeness_pct}% cells populated (
                        {analytics.missing_cells} blank of{' '}
                        {analytics.total_cells})
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Duplicate Detection
                    </p>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                        {analytics.duplicate_count}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                        {analytics.duplicate_count === 0
                            ? 'No duplicate records detected.'
                            : 'Exact duplicate rows found.'}
                    </p>
                    {analytics.duplicate_count > 0 && (
                        <button
                            type="button"
                            onClick={onDeduplicate}
                            className="mt-3 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                        >
                            Remove All Extra Copies
                        </button>
                    )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Executive Reporting
                    </p>
                    <p className="mt-2 text-sm text-slate-600">
                        Generate a clean, print-ready summary report with live
                        KPIs and tables.
                    </p>
                    <Link
                        href={route('workspaces.report', workspaceId)}
                        className="mt-4 inline-block rounded-lg bg-[#1e4631] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163625]"
                    >
                        Open Printable Report →
                    </Link>
                </div>
            </div>

            {/* Manual Duplicate Records Inspector */}
            {(analytics.duplicate_groups?.length ?? 0) > 0 && (
                <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-100 pb-3">
                        <div>
                            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-900">
                                Duplicate Records Inspector ({analytics.duplicate_groups?.length} group(s))
                            </h3>
                            <p className="text-xs text-slate-500">
                                Review matching records side-by-side and manually delete the exact copy you want to remove.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onDeduplicate}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                        >
                            Auto-Remove Extra Copies ({analytics.duplicate_count})
                        </button>
                    </div>
                    <div className="mt-4 space-y-4">
                        {analytics.duplicate_groups?.map((group, gIdx) => (
                            <div
                                key={`${group.label}-${gIdx}`}
                                className="overflow-hidden rounded-lg border border-slate-200"
                            >
                                <div className="flex items-center justify-between bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700">
                                    <span>
                                        Matching Group: {group.label}
                                    </span>
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-900">
                                        {group.count} identical rows
                                    </span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-slate-200 text-xs">
                                        <thead className="bg-white">
                                            <tr>
                                                <th className="px-3 py-2 text-left font-semibold text-slate-500">
                                                    Record
                                                </th>
                                                <th className="px-3 py-2 text-left font-semibold text-slate-500">
                                                    Status
                                                </th>
                                                {fields.slice(0, 5).map((f) => (
                                                    <th
                                                        key={f.key}
                                                        className="px-3 py-2 text-left font-semibold text-slate-500"
                                                    >
                                                        {f.label}
                                                    </th>
                                                ))}
                                                <th className="px-3 py-2 text-right font-semibold text-slate-500">
                                                    Action
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {group.records.map((rec) => (
                                                <tr
                                                    key={rec.id}
                                                    className={
                                                        rec.is_original
                                                            ? 'bg-white'
                                                            : 'bg-amber-50/40'
                                                    }
                                                >
                                                    <td className="px-3 py-2 font-semibold text-slate-800">
                                                        #{rec.id}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {rec.is_original ? (
                                                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                                                First Seen
                                                            </span>
                                                        ) : (
                                                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                                                                Duplicate Copy
                                                            </span>
                                                        )}
                                                    </td>
                                                    {fields
                                                        .slice(0, 5)
                                                        .map((f) => (
                                                            <td
                                                                key={f.key}
                                                                className="max-w-[160px] truncate px-3 py-2 text-slate-600"
                                                            >
                                                                {rec.data[
                                                                    f.key
                                                                ] || '—'}
                                                            </td>
                                                        ))}
                                                    <td className="whitespace-nowrap px-3 py-2 text-right">
                                                        <Link
                                                            href={route(
                                                                'workspaces.records.show',
                                                                [
                                                                    workspaceId,
                                                                    rec.id,
                                                                ]
                                                            )}
                                                            className="mr-3 font-medium text-[#1e4631] hover:underline"
                                                        >
                                                            View
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onDeleteRecord(
                                                                    rec.id
                                                                )
                                                            }
                                                            className="font-semibold text-red-700 hover:underline"
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Interactive Graphs Row: SVG Donut Chart + Top-N Numeric Leaderboard */}
            <div className="grid gap-6 lg:grid-cols-2">
                {activeDistribution && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                    Distribution Donut &amp; Bar Chart
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Proportional breakdown by{' '}
                                    {activeDistribution.label}
                                </p>
                            </div>
                            {analytics.distributions.length > 1 && (
                                <select
                                    value={activeDistribution.key}
                                    onChange={(e) =>
                                        setSelectedDistKey(e.target.value)
                                    }
                                    className="rounded-lg border-slate-300 py-1 text-xs"
                                >
                                    {analytics.distributions.map((d) => (
                                        <option key={d.key} value={d.key}>
                                            {d.label}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>
                        <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
                            <svg
                                viewBox="0 0 140 140"
                                className="h-40 w-40 shrink-0 -rotate-90"
                            >
                                <circle
                                    cx="70"
                                    cy="70"
                                    r="54"
                                    fill="transparent"
                                    stroke="#f1f5f9"
                                    strokeWidth="22"
                                />
                                {donutSegments.map((seg) => (
                                    <circle
                                        key={seg.value}
                                        cx="70"
                                        cy="70"
                                        r="54"
                                        fill="transparent"
                                        stroke={seg.color}
                                        strokeWidth="22"
                                        strokeDasharray={seg.dashArray}
                                        strokeDashoffset={seg.dashOffset}
                                    />
                                ))}
                            </svg>
                            <div className="w-full flex-1 space-y-2.5">
                                {donutSegments.map((seg) => (
                                    <div key={seg.value}>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="flex items-center gap-2 font-medium text-slate-700">
                                                <span
                                                    className="h-2.5 w-2.5 rounded-full"
                                                    style={{
                                                        backgroundColor:
                                                            seg.color,
                                                    }}
                                                />
                                                {seg.value}
                                            </span>
                                            <span className="tabular-nums text-slate-500">
                                                {seg.count} ({seg.pct}%)
                                            </span>
                                        </div>
                                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className="h-full rounded-full"
                                                style={{
                                                    width: `${seg.pct}%`,
                                                    backgroundColor: seg.color,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {numericFields.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                    Top Records Graph
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Highest values ranked across records
                                </p>
                            </div>
                            <select
                                value={leaderboardFieldKey}
                                onChange={(e) =>
                                    setLeaderboardFieldKey(e.target.value)
                                }
                                className="rounded-lg border-slate-300 py-1 text-xs"
                            >
                                {numericFields.map((f) => (
                                    <option key={f.key} value={f.key}>
                                        {f.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="mt-4 space-y-2.5">
                            {leaderboard.items.map((item) => {
                                const widthPct = Math.max(
                                    4,
                                    Math.round(
                                        (Math.abs(item.value) /
                                            leaderboard.max) *
                                            100
                                    )
                                );
                                return (
                                    <div key={item.id}>
                                        <div className="flex justify-between text-xs font-medium text-slate-700">
                                            <span className="truncate pr-3">
                                                {item.label}
                                            </span>
                                            <span className="shrink-0 font-semibold tabular-nums text-[#1e4631]">
                                                {item.value.toLocaleString(
                                                    undefined,
                                                    {
                                                        maximumFractionDigits: 2,
                                                    }
                                                )}
                                            </span>
                                        </div>
                                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className="h-full rounded-full bg-[#1e4631]"
                                                style={{
                                                    width: `${widthPct}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Numeric Summaries */}
            {analytics.numeric_summaries.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
                        Numeric Column Aggregations (SUM / AVG / MIN / MAX)
                    </h3>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {analytics.numeric_summaries.map((item) => (
                            <div
                                key={item.key}
                                className="rounded-lg border border-slate-200 bg-slate-50 p-4"
                            >
                                <p className="text-sm font-semibold text-slate-900">
                                    {item.label}
                                </p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-[#1e4631]">
                                    {formatNumber(item.sum, item.data_type)}
                                </p>
                                <div className="mt-2 grid grid-cols-3 gap-2 border-t border-slate-200 pt-2 text-xs text-slate-600">
                                    <div>
                                        <span className="block text-slate-400">
                                            Avg
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                            {formatNumber(
                                                item.avg,
                                                item.data_type
                                            )}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-400">
                                            Min
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                            {formatNumber(
                                                item.min,
                                                item.data_type
                                            )}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-400">
                                            Max
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                            {formatNumber(
                                                item.max,
                                                item.data_type
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Interactive Pivot / Cross-Tab Matrix */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                            Interactive Pivot / Cross-Tab Matrix
                        </h3>
                        <p className="text-xs text-slate-500">
                            Cross-tabulate any two dimensions with live record
                            counts or numeric sums.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <select
                            value={pivotRowKey}
                            onChange={(e) => setPivotRowKey(e.target.value)}
                            className="rounded-lg border-slate-300 py-1.5 text-xs"
                        >
                            {fields.map((f) => (
                                <option key={f.key} value={f.key}>
                                    Rows: {f.label}
                                </option>
                            ))}
                        </select>
                        <select
                            value={pivotColKey}
                            onChange={(e) => setPivotColKey(e.target.value)}
                            className="rounded-lg border-slate-300 py-1.5 text-xs"
                        >
                            {fields.map((f) => (
                                <option key={f.key} value={f.key}>
                                    Cols: {f.label}
                                </option>
                            ))}
                        </select>
                        <select
                            value={pivotMetricKey}
                            onChange={(e) => setPivotMetricKey(e.target.value)}
                            className="rounded-lg border-slate-300 py-1.5 text-xs"
                        >
                            <option value="count">Metric: Record Count</option>
                            {numericFields.map((f) => (
                                <option key={f.key} value={f.key}>
                                    Metric: Sum of {f.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {pivotData.rowKeys.length > 0 &&
                pivotData.colKeys.length > 0 ? (
                    <div className="mt-4 overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-xs">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="px-3 py-2 text-left font-semibold uppercase tracking-wider text-slate-500">
                                        {fields.find(
                                            (f) => f.key === pivotRowKey
                                        )?.label ?? 'Row'}
                                    </th>
                                    {pivotData.colKeys.map((ck) => (
                                        <th
                                            key={ck}
                                            className="px-3 py-2 text-right font-semibold uppercase tracking-wider text-slate-500"
                                        >
                                            {ck}
                                        </th>
                                    ))}
                                    <th className="bg-slate-100 px-3 py-2 text-right font-bold uppercase tracking-wider text-slate-700">
                                        Total
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {pivotData.rowKeys.map((rk) => {
                                    const rowTotal = pivotData.colKeys.reduce(
                                        (acc, ck) =>
                                            acc +
                                            (pivotData.matrix[rk]?.[ck] ?? 0),
                                        0
                                    );
                                    return (
                                        <tr
                                            key={rk}
                                            className="hover:bg-slate-50"
                                        >
                                            <td className="px-3 py-2 font-semibold text-slate-800">
                                                {rk}
                                            </td>
                                            {pivotData.colKeys.map((ck) => {
                                                const val =
                                                    pivotData.matrix[rk]?.[
                                                        ck
                                                    ] ?? 0;
                                                return (
                                                    <td
                                                        key={ck}
                                                        className="px-3 py-2 text-right tabular-nums text-slate-600"
                                                    >
                                                        {val > 0
                                                            ? val.toLocaleString(
                                                                  undefined,
                                                                  {
                                                                      maximumFractionDigits: 2,
                                                                  }
                                                              )
                                                            : '—'}
                                                    </td>
                                                );
                                            })}
                                            <td className="bg-slate-50 px-3 py-2 text-right font-bold tabular-nums text-[#1e4631]">
                                                {rowTotal.toLocaleString(
                                                    undefined,
                                                    { maximumFractionDigits: 2 }
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="mt-4 text-xs text-slate-500">
                        Add records to generate a pivot matrix.
                    </p>
                )}
            </div>
        </section>
    );
}
