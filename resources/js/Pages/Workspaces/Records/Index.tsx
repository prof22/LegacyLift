import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnalyticsGraphs from '@/Components/AnalyticsGraphs';
import DomainStudio from '@/Components/DomainStudio';
import PrimaryButton from '@/Components/PrimaryButton';
import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';

type Field = {
    key: string;
    label: string;
    data_type: string;
    is_required: boolean;
    is_display: boolean;
};

type RecordRow = {
    id: number;
    data: Record<string, string | null>;
    created_at: string;
};

type Paginator<T> = {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page: number;
    last_page: number;
    total: number;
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

type ActivityLog = {
    id: number;
    action: string;
    summary: string;
    changes: Record<string, unknown> | null;
    user_name: string;
    created_at: string;
};

type SavedView = {
    name: string;
    search: string;
    filter_field: string;
    filter_value: string;
    sort: string | null;
    direction: 'asc' | 'desc';
};

type ViewTab = 'grid' | 'kanban' | 'analytics' | 'domain' | 'audit';

function getStatusBadgeClass(value: string | null): string | null {
    if (!value) return null;
    const v = value.trim().toLowerCase();
    if (
        ['paid', 'in stock', 'checked in', 'discharged', 'confirmed', 'active', 'completed', 'ready for discharge'].includes(
            v
        )
    ) {
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (
        ['low stock', 'partial', 'pending', 'under observation', 'in treatment', 'checked out'].includes(
            v
        )
    ) {
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    if (['reorder', 'overdue', 'cancelled', 'inactive', 'failed'].includes(v)) {
        return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    return null;
}

export default function RecordsIndex({
    workspace,
    fields,
    records,
    kanbanRecords,
    analytics,
    activityLogs,
    search,
    total_records,
    sort,
    direction,
    per_page,
    visible_fields,
    saved_views = [],
    filter_field,
    filter_value,
}: {
    workspace: {
        id: number;
        name: string;
        domain?: string;
        domain_config?: Record<string, unknown>;
    };
    fields: Field[];
    records: Paginator<RecordRow>;
    kanbanRecords: RecordRow[];
    analytics: Analytics;
    activityLogs: ActivityLog[];
    search: string;
    total_records: number;
    sort: string | null;
    direction: 'asc' | 'desc';
    per_page: number;
    visible_fields: string[];
    saved_views?: SavedView[];
    filter_field: string;
    filter_value: string;
}) {
    const [activeTab, setActiveTab] = useState<ViewTab>('grid');
    const [query, setQuery] = useState(search);
    const [pageSize, setPageSize] = useState(per_page);
    const [visibleKeys, setVisibleKeys] = useState<string[]>(visible_fields);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [filterField, setFilterField] = useState(filter_field);
    const [filterValue, setFilterValue] = useState(filter_value);
    const [onlyDuplicates, setOnlyDuplicates] = useState(false);

    // Inline cell editing state
    const [editingCell, setEditingCell] = useState<{
        recordId: number;
        fieldKey: string;
    } | null>(null);
    const [cellDraft, setCellDraft] = useState('');
    const [savingCell, setSavingCell] = useState(false);

    // Kanban grouping field
    const [kanbanFieldKey, setKanbanFieldKey] = useState<string>(
        analytics.kanban_candidates[0] ?? fields[0]?.key ?? ''
    );

    // Saved Views & Bulk Batch Update state
    const [newViewName, setNewViewName] = useState('');
    const [showSaveView, setShowSaveView] = useState(false);
    const [bulkFieldKey, setBulkFieldKey] = useState<string>(
        fields[0]?.key ?? ''
    );
    const [bulkFieldValue, setBulkFieldValue] = useState('');

    // Interactive Pivot Table state
    const textFields = fields.filter((f) => f.data_type === 'text');
    const numericFields = fields.filter((f) =>
        ['number', 'currency'].includes(f.data_type)
    );
    const [pivotRowKey, setPivotRowKey] = useState<string>(
        analytics.kanban_candidates[0] ?? textFields[0]?.key ?? fields[0]?.key ?? ''
    );
    const [pivotColKey, setPivotColKey] = useState<string>(
        analytics.kanban_candidates[1] ?? textFields[1]?.key ?? textFields[0]?.key ?? ''
    );
    const [pivotMetricKey, setPivotMetricKey] = useState<string>('count');

    const importInput = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            if (query !== search) {
                router.get(
                    route('workspaces.records.index', workspace.id),
                    {
                        search: query,
                        per_page: pageSize,
                        sort: sort ?? undefined,
                        direction,
                        filter_field: filterField || undefined,
                        filter_value: filterValue || undefined,
                    },
                    {
                        preserveState: true,
                        replace: true,
                        onSuccess: () => setSelectedIds([]),
                    }
                );
            }
        }, 300);
        return () => window.clearTimeout(timer);
    }, [query]);

    const onSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
    };

    const toggleSort = (field: Field) => {
        const nextDirection =
            sort === field.key && direction === 'asc' ? 'desc' : 'asc';
        router.get(
            route('workspaces.records.index', workspace.id),
            {
                search: query,
                per_page: pageSize,
                sort: field.key,
                direction: nextDirection,
                filter_field: filterField || undefined,
                filter_value: filterValue || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const remove = (id: number) => {
        if (window.confirm('Delete this record?')) {
            router.delete(
                route('workspaces.records.destroy', [workspace.id, id])
            );
        }
    };

    const bulkRemove = () => {
        if (
            selectedIds.length &&
            window.confirm(`Delete ${selectedIds.length} selected records?`)
        ) {
            router.delete(
                route('workspaces.records.bulk-destroy', workspace.id),
                {
                    data: { record_ids: selectedIds },
                    onSuccess: () => setSelectedIds([]),
                }
            );
        }
    };

    const importCsv = (file?: File) => {
        if (file) {
            router.post(
                route('workspaces.records.import', workspace.id),
                { file },
                {
                    forceFormData: true,
                    onSuccess: () => {
                        if (importInput.current) importInput.current.value = '';
                    },
                }
            );
        }
    };

    const applyFilter = () =>
        router.get(
            route('workspaces.records.index', workspace.id),
            {
                search: query,
                per_page: pageSize,
                sort: sort ?? undefined,
                direction,
                filter_field: filterField || undefined,
                filter_value: filterValue || undefined,
            },
            { preserveState: true, replace: true }
        );

    const startInlineEdit = (
        recordId: number,
        fieldKey: string,
        currentValue: string | null
    ) => {
        setEditingCell({ recordId, fieldKey });
        setCellDraft(currentValue ?? '');
    };

    const saveInlineEdit = () => {
        if (!editingCell || savingCell) return;
        setSavingCell(true);
        router.patch(
            route('workspaces.records.cell', [
                workspace.id,
                editingCell.recordId,
            ]),
            {
                field_key: editingCell.fieldKey,
                value: cellDraft,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingCell(null);
                },
                onFinish: () => {
                    setSavingCell(false);
                },
            }
        );
    };

    const moveKanbanCard = (recordId: number, targetStatus: string) => {
        if (!kanbanFieldKey) return;
        router.patch(
            route('workspaces.records.cell', [workspace.id, recordId]),
            {
                field_key: kanbanFieldKey,
                value: targetStatus,
            },
            { preserveScroll: true }
        );
    };

    const handleDeduplicate = () => {
        if (
            analytics.duplicate_count > 0 &&
            window.confirm(
                `Remove ${analytics.duplicate_count} duplicate record(s)?`
            )
        ) {
            router.post(
                route('workspaces.records.deduplicate', workspace.id),
                {},
                { preserveScroll: true }
            );
        }
    };

    const handleSaveView = () => {
        if (!newViewName.trim()) return;
        router.post(
            route('workspaces.records.saved-views.store', workspace.id),
            {
                name: newViewName.trim(),
                search: query,
                filter_field: filterField || null,
                filter_value: filterValue || null,
                sort: sort ?? null,
                direction,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setNewViewName('');
                    setShowSaveView(false);
                },
            }
        );
    };

    const applySavedView = (view: SavedView) => {
        setQuery(view.search || '');
        setFilterField(view.filter_field || '');
        setFilterValue(view.filter_value || '');
        router.get(
            route('workspaces.records.index', workspace.id),
            {
                search: view.search || undefined,
                filter_field: view.filter_field || undefined,
                filter_value: view.filter_value || undefined,
                sort: view.sort ?? undefined,
                direction: view.direction || 'asc',
                per_page: pageSize,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleBulkUpdate = () => {
        if (!selectedIds.length || !bulkFieldKey) return;
        router.patch(
            route('workspaces.records.bulk-update', workspace.id),
            {
                record_ids: selectedIds,
                field_key: bulkFieldKey,
                value: bulkFieldValue,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setBulkFieldValue('');
                    setSelectedIds([]);
                },
            }
        );
    };

    const cloneRecord = (recordId: number) => {
        router.post(
            route('workspaces.records.clone', [workspace.id, recordId]),
            {},
            { preserveScroll: true }
        );
    };

    const pivotData = useMemo(() => {
        if (!pivotRowKey || !pivotColKey) {
            return { rowKeys: [], colKeys: [], matrix: {} as Record<string, Record<string, number>> };
        }
        const rowSet = new Set<string>();
        const colSet = new Set<string>();
        const matrix: Record<string, Record<string, number>> = {};

        for (const rec of kanbanRecords) {
            const rVal = String(rec.data[pivotRowKey] ?? '').trim() || '—';
            const cVal = String(rec.data[pivotColKey] ?? '').trim() || '—';
            rowSet.add(rVal);
            colSet.add(cVal);
            if (!matrix[rVal]) matrix[rVal] = {};
            if (pivotMetricKey === 'count') {
                matrix[rVal][cVal] = (matrix[rVal][cVal] ?? 0) + 1;
            } else {
                const raw = String(rec.data[pivotMetricKey] ?? '').replace(/[,$€£\s]/g, '');
                const num = Number(raw);
                matrix[rVal][cVal] = (matrix[rVal][cVal] ?? 0) + (Number.isFinite(num) ? num : 0);
            }
        }
        return {
            rowKeys: Array.from(rowSet).slice(0, 12),
            colKeys: Array.from(colSet).slice(0, 8),
            matrix,
        };
    }, [kanbanRecords, pivotRowKey, pivotColKey, pivotMetricKey]);

    const displayField = fields.find((field) => field.is_display) ?? fields[0];
    const visibleFields = fields.filter((field) =>
        visibleKeys.includes(field.key)
    );

    const numericSummaryMap = useMemo(() => {
        const map: Record<string, NumericSummary> = {};
        for (const item of analytics.numeric_summaries) {
            map[item.key] = item;
        }
        return map;
    }, [analytics.numeric_summaries]);

    const kanbanColumns = useMemo(() => {
        if (!kanbanFieldKey) return [];
        const groups: Record<string, RecordRow[]> = {};
        for (const row of kanbanRecords) {
            const raw = row.data[kanbanFieldKey];
            const bucket =
                raw && String(raw).trim() !== ''
                    ? String(raw).trim()
                    : 'Unassigned';
            if (!groups[bucket]) groups[bucket] = [];
            groups[bucket].push(row);
        }
        return Object.entries(groups).map(([label, items]) => ({
            label,
            items,
        }));
    }, [kanbanRecords, kanbanFieldKey]);

    const formatNumber = (val: number, dataType: string) => {
        if (dataType === 'currency') {
            return val.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            });
        }
        return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
    };

    const healthColor =
        analytics.health_score >= 85
            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
            : analytics.health_score >= 65
              ? 'text-amber-700 bg-amber-50 border-amber-200'
              : 'text-rose-700 bg-rose-50 border-rose-200';

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-slate-800">
                        {workspace.name}
                    </h2>
                    <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${healthColor}`}
                    >
                        Health {analytics.health_score}%
                    </span>
                </div>
            }
        >
            <Head title={`${workspace.name} — Workspace`} />

            <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-7 sm:px-6 lg:px-8">
                {/* Top Header */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <Link
                            href={route('workspaces.show', workspace.id)}
                            className="text-xs font-semibold uppercase tracking-wider text-[#1e4631] hover:underline"
                        >
                            ← Workspace Overview &amp; Schema
                        </Link>
                        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                            {workspace.name}
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Click any cell to edit inline, switch to Kanban or
                            Analytics, or inspect the full audit trail.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            ref={importInput}
                            type="file"
                            accept=".csv,text/csv"
                            className="hidden"
                            onChange={(event) =>
                                importCsv(event.target.files?.[0])
                            }
                        />
                        <button
                            onClick={() => importInput.current?.click()}
                            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                        >
                            Append CSV
                        </button>
                        <a
                            href={route('workspaces.export', workspace.id)}
                            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                        >
                            Export CSV
                        </a>
                        <a
                            href={route('workspaces.export-json', workspace.id)}
                            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                        >
                            Export JSON
                        </a>
                        <Link
                            href={route('workspaces.report', workspace.id)}
                            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                        >
                            Print Report
                        </Link>
                        <PrimaryButton
                            as="a"
                            href={route(
                                'workspaces.records.create',
                                workspace.id
                            )}
                            className="bg-[#1e4631] hover:bg-[#163625]"
                        >
                            + Add Record
                        </PrimaryButton>
                    </div>
                </div>

                {/* Classic Summary Strip */}
                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Total Records
                        </p>
                        <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                            {total_records.toLocaleString()}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Schema Fields
                        </p>
                        <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                            {fields.length}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Data Health Score
                        </p>
                        <div className="mt-1 flex items-baseline gap-2">
                            <p className="text-2xl font-bold tabular-nums text-slate-900">
                                {analytics.health_score}%
                            </p>
                            <span className="text-xs text-slate-500">
                                {analytics.completeness_pct}% complete
                            </span>
                        </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Audit Events
                        </p>
                        <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                            {activityLogs.length}
                        </p>
                    </div>
                </section>

                {/* View Mode Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
                    <div className="flex gap-1">
                        {(
                            [
                                {
                                    id: 'grid',
                                    label: 'Spreadsheet Grid',
                                    badge: 'Excel+',
                                },
                                {
                                    id: 'kanban',
                                    label: 'Kanban Board',
                                    badge: 'Beyond Excel',
                                },
                                {
                                    id: 'analytics',
                                    label: 'Data Analysis & Graphs',
                                    badge: 'Charts',
                                },
                                {
                                    id: 'domain',
                                    label: 'Domain & Formula Studio',
                                    badge: (workspace.domain || 'general').toUpperCase(),
                                },
                                {
                                    id: 'audit',
                                    label: 'Audit Trail',
                                    badge: String(activityLogs.length),
                                },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                                    activeTab === tab.id
                                        ? 'border-[#1e4631] text-[#1e4631]'
                                        : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                        activeTab === tab.id
                                            ? 'bg-[#eef5f0] text-[#1e4631]'
                                            : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    {tab.badge}
                                </span>
                            </button>
                        ))}
                    </div>
                    {analytics.duplicate_count > 0 && (
                        <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
                            <span>
                                {analytics.duplicate_count} duplicate row(s)
                                detected
                            </span>
                            <button
                                type="button"
                                onClick={() => setActiveTab('analytics')}
                                className="font-semibold underline hover:text-amber-950"
                            >
                                Inspect &amp; delete manually
                            </button>
                            <span className="text-amber-400">·</span>
                            <button
                                type="button"
                                onClick={() => setOnlyDuplicates((v) => !v)}
                                className="font-semibold underline hover:text-amber-950"
                            >
                                {onlyDuplicates ? 'Show all rows' : 'Filter duplicates in grid'}
                            </button>
                            <span className="text-amber-400">·</span>
                            <button
                                type="button"
                                onClick={handleDeduplicate}
                                className="font-semibold underline hover:text-amber-950"
                            >
                                Auto-deduplicate
                            </button>
                        </div>
                    )}
                </div>

                {/* TAB 1: SPREADSHEET GRID */}
                {activeTab === 'grid' && (
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
                            <div>
                                <h2 className="font-semibold text-slate-900">
                                    Records
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {records.total.toLocaleString()} matching
                                    this view · Click any cell to edit inline
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <form onSubmit={onSearch} className="relative">
                                    <input
                                        name="search"
                                        value={query}
                                        onChange={(event) =>
                                            setQuery(event.target.value)
                                        }
                                        placeholder="Search as you type…"
                                        className="w-64 rounded-lg border-slate-300 pl-3 pr-9 text-sm focus:border-[#1e4631] focus:ring-[#1e4631]"
                                    />
                                    <span className="pointer-events-none absolute right-3 top-2.5 text-slate-400">
                                        ⌕
                                    </span>
                                </form>
                                <label className="text-sm text-slate-500">
                                    Rows{' '}
                                    <select
                                        value={pageSize}
                                        onChange={(event) => {
                                            const size = Number(
                                                event.target.value
                                            );
                                            setPageSize(size);
                                            router.get(
                                                route(
                                                    'workspaces.records.index',
                                                    workspace.id
                                                ),
                                                {
                                                    search: query,
                                                    per_page: size,
                                                },
                                                {
                                                    preserveState: true,
                                                    replace: true,
                                                }
                                            );
                                        }}
                                        className="ml-1 rounded-lg border-slate-300 py-1.5 text-sm"
                                    >
                                        <option>15</option>
                                        <option>25</option>
                                        <option>50</option>
                                        <option>100</option>
                                    </select>
                                </label>
                                <details className="relative">
                                    <summary className="cursor-pointer list-none rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                                        Columns
                                    </summary>
                                    <div className="absolute right-0 z-20 mt-2 w-56 rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
                                        {fields.map((field) => (
                                            <label
                                                key={field.key}
                                                className="flex items-center gap-2 py-1.5 text-sm text-slate-700"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={visibleKeys.includes(
                                                        field.key
                                                    )}
                                                    onChange={(event) => {
                                                        const next = event
                                                            .target.checked
                                                            ? [
                                                                  ...visibleKeys,
                                                                  field.key,
                                                              ]
                                                            : visibleKeys.filter(
                                                                  (key) =>
                                                                      key !==
                                                                      field.key
                                                              );
                                                        setVisibleKeys(next);
                                                        router.patch(
                                                            route(
                                                                'workspaces.records.view',
                                                                workspace.id
                                                            ),
                                                            {
                                                                visible_fields:
                                                                    next,
                                                            },
                                                            {
                                                                preserveScroll: true,
                                                            }
                                                        );
                                                    }}
                                                />
                                                {field.label}
                                            </label>
                                        ))}
                                    </div>
                                </details>
                            </div>
                        </div>

                        {selectedIds.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50 px-5 py-3 text-sm">
                                <span className="font-semibold text-emerald-950">
                                    {selectedIds.length} selected
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                    <select
                                        value={bulkFieldKey}
                                        onChange={(e) =>
                                            setBulkFieldKey(e.target.value)
                                        }
                                        className="rounded-lg border-slate-300 py-1 text-xs"
                                    >
                                        {fields.map((f) => (
                                            <option key={f.key} value={f.key}>
                                                Set {f.label}
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        value={bulkFieldValue}
                                        onChange={(e) =>
                                            setBulkFieldValue(e.target.value)
                                        }
                                        placeholder="New value..."
                                        className="w-40 rounded-lg border-slate-300 py-1 text-xs"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleBulkUpdate}
                                        className="rounded-lg bg-[#1e4631] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#163625]"
                                    >
                                        Batch Update
                                    </button>
                                    <button
                                        type="button"
                                        onClick={bulkRemove}
                                        className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                                    >
                                        Delete Selected
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Saved Views Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                    Saved Views:
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        applySavedView({
                                            name: 'All',
                                            search: '',
                                            filter_field: '',
                                            filter_value: '',
                                            sort: null,
                                            direction: 'asc',
                                        })
                                    }
                                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                >
                                    All Records
                                </button>
                                {saved_views.map((sv, idx) => (
                                    <div
                                        key={`${sv.name}-${idx}`}
                                        className="inline-flex items-center rounded-full border border-emerald-200 bg-[#eef5f0] text-xs font-medium text-[#1e4631]"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => applySavedView(sv)}
                                            className="px-2.5 py-1 hover:underline"
                                        >
                                            {sv.name}
                                        </button>
                                        <button
                                            type="button"
                                            title="Remove saved view"
                                            onClick={() =>
                                                router.delete(
                                                    route(
                                                        'workspaces.records.saved-views.destroy',
                                                        [workspace.id, idx]
                                                    ),
                                                    { preserveScroll: true }
                                                )
                                            }
                                            className="pr-2 text-[10px] text-slate-500 hover:text-red-700"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center gap-2">
                                {showSaveView ? (
                                    <div className="flex items-center gap-1.5">
                                        <input
                                            value={newViewName}
                                            onChange={(e) =>
                                                setNewViewName(e.target.value)
                                            }
                                            placeholder="View name..."
                                            className="w-36 rounded-lg border-slate-300 py-1 text-xs"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleSaveView}
                                            className="rounded-lg bg-[#1e4631] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#163625]"
                                        >
                                            Save
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowSaveView(false)
                                            }
                                            className="px-1.5 py-1 text-xs text-slate-500"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setShowSaveView(true)}
                                        className="text-xs font-semibold text-[#1e4631] hover:underline"
                                    >
                                        + Save Current View
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Filter field
                                </label>
                                <select
                                    value={filterField}
                                    onChange={(event) =>
                                        setFilterField(event.target.value)
                                    }
                                    className="min-w-48 rounded-lg border-slate-300 text-sm"
                                >
                                    <option value="">Choose a field</option>
                                    {fields.map((field) => (
                                        <option
                                            key={field.key}
                                            value={field.key}
                                        >
                                            {field.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Exact value
                                </label>
                                <input
                                    value={filterValue}
                                    onChange={(event) =>
                                        setFilterValue(event.target.value)
                                    }
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter')
                                            applyFilter();
                                    }}
                                    placeholder="e.g. Active"
                                    className="w-56 rounded-lg border-slate-300 text-sm"
                                />
                            </div>
                            <button
                                onClick={applyFilter}
                                className="rounded-lg bg-[#1e4631] px-4 py-2 text-sm font-medium text-white hover:bg-[#163625]"
                            >
                                Apply filter
                            </button>
                            {(filter_field || filter_value) && (
                                <button
                                    onClick={() => {
                                        setFilterField('');
                                        setFilterValue('');
                                        router.get(
                                            route(
                                                'workspaces.records.index',
                                                workspace.id
                                            ),
                                            {
                                                search: query,
                                                per_page: pageSize,
                                            },
                                            {
                                                preserveState: true,
                                                replace: true,
                                            }
                                        );
                                    }}
                                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white"
                                >
                                    Clear
                                </button>
                            )}
                        </div>

                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-slate-50">
                                    <tr>
                                        <th className="px-4 py-3">
                                            <input
                                                aria-label="Select all visible records"
                                                type="checkbox"
                                                checked={
                                                    records.data.length > 0 &&
                                                    records.data.every((row) =>
                                                        selectedIds.includes(
                                                            row.id
                                                        )
                                                    )
                                                }
                                                onChange={(event) =>
                                                    setSelectedIds(
                                                        event.target.checked
                                                            ? records.data.map(
                                                                  (row) =>
                                                                      row.id
                                                              )
                                                            : []
                                                    )
                                                }
                                            />
                                        </th>
                                        {visibleFields.map((field) => (
                                            <th
                                                key={field.key}
                                                className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                                            >
                                                <button
                                                    onClick={() =>
                                                        toggleSort(field)
                                                    }
                                                    className="hover:text-[#1e4631]"
                                                >
                                                    {field.label}
                                                    <span className="ml-2 font-normal normal-case text-slate-400">
                                                        {field.data_type}
                                                    </span>
                                                    <span className="ml-1">
                                                        {sort === field.key
                                                            ? direction ===
                                                              'asc'
                                                                ? '↑'
                                                                : '↓'
                                                            : '↕'}
                                                    </span>
                                                </button>
                                            </th>
                                        ))}
                                        <th className="sticky right-0 bg-slate-50 px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {(onlyDuplicates
                                        ? records.data.filter((r) =>
                                              (analytics.all_duplicate_member_ids ?? []).includes(r.id)
                                          )
                                        : records.data
                                    ).map((record) => {
                                        const isDuplicateMember = (
                                            analytics.all_duplicate_member_ids ?? []
                                        ).includes(record.id);
                                        const isExtraDuplicate =
                                            analytics.duplicate_record_ids.includes(record.id);
                                        return (
                                        <tr
                                            key={record.id}
                                            className={
                                                isDuplicateMember
                                                    ? 'bg-amber-50/50 hover:bg-amber-50'
                                                    : 'hover:bg-slate-50/80'
                                            }
                                        >
                                            <td className="px-4 py-3">
                                                <input
                                                    aria-label={`Select record ${record.id}`}
                                                    type="checkbox"
                                                    checked={selectedIds.includes(
                                                        record.id
                                                    )}
                                                    onChange={(event) =>
                                                        setSelectedIds(
                                                            event.target.checked
                                                                ? [
                                                                      ...selectedIds,
                                                                      record.id,
                                                                  ]
                                                                : selectedIds.filter(
                                                                      (id) =>
                                                                          id !==
                                                                          record.id
                                                                  )
                                                        )
                                                    }
                                                />
                                            </td>
                                            {visibleFields.map((field) => {
                                                const isEditing =
                                                    editingCell?.recordId ===
                                                        record.id &&
                                                    editingCell?.fieldKey ===
                                                        field.key;
                                                const val =
                                                    record.data[field.key] ??
                                                    null;

                                                return (
                                                    <td
                                                        key={field.key}
                                                        className="max-w-xs whitespace-nowrap px-4 py-2.5 text-sm text-slate-700"
                                                    >
                                                        {isEditing ? (
                                                            <div className="flex items-center gap-1">
                                                                <input
                                                                    autoFocus
                                                                    type={
                                                                        field.data_type ===
                                                                        'date'
                                                                            ? 'date'
                                                                            : 'text'
                                                                    }
                                                                    value={
                                                                        cellDraft
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        setCellDraft(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    onKeyDown={(
                                                                        e
                                                                    ) => {
                                                                        if (
                                                                            e.key ===
                                                                            'Enter'
                                                                        ) {
                                                                            e.preventDefault();
                                                                            saveInlineEdit();
                                                                        } else if (
                                                                            e.key ===
                                                                            'Escape'
                                                                        ) {
                                                                            setEditingCell(
                                                                                null
                                                                            );
                                                                        }
                                                                    }}
                                                                    className="w-36 rounded border border-[#1e4631] px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#1e4631]"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        savingCell
                                                                    }
                                                                    onClick={
                                                                        saveInlineEdit
                                                                    }
                                                                    className="rounded bg-[#1e4631] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#163625]"
                                                                >
                                                                    Save
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingCell(
                                                                            null
                                                                        )
                                                                    }
                                                                    className="rounded px-1.5 py-1 text-[11px] text-slate-500 hover:bg-slate-100"
                                                                >
                                                                    ✕
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                title="Click to edit inline"
                                                                onClick={() =>
                                                                    startInlineEdit(
                                                                        record.id,
                                                                        field.key,
                                                                        val
                                                                    )
                                                                }
                                                                className="group flex w-full items-center justify-between gap-2 rounded px-1 py-0.5 text-left hover:bg-slate-100"
                                                            >
                                                                <span
                                                                    className={
                                                                        field.key ===
                                                                        displayField?.key
                                                                            ? 'font-medium text-slate-900'
                                                                            : ''
                                                                    }
                                                                >
                                                                    {val !==
                                                                        null &&
                                                                    val !==
                                                                        '' ? (
                                                                        (() => {
                                                                            const badge =
                                                                                getStatusBadgeClass(
                                                                                    String(
                                                                                        val
                                                                                    )
                                                                                );
                                                                            return badge ? (
                                                                                <span
                                                                                    className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${badge}`}
                                                                                >
                                                                                    {
                                                                                        val
                                                                                    }
                                                                                </span>
                                                                            ) : (
                                                                                val
                                                                            );
                                                                        })()
                                                                    ) : (
                                                                        <span className="text-slate-300">
                                                                            —
                                                                        </span>
                                                                    )}
                                                                    {field.key ===
                                                                        displayField?.key &&
                                                                        isDuplicateMember && (
                                                                            <span
                                                                                className={`ml-2 inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                                                                    isExtraDuplicate
                                                                                        ? 'bg-amber-100 text-amber-900'
                                                                                        : 'bg-slate-200 text-slate-700'
                                                                                }`}
                                                                            >
                                                                                {isExtraDuplicate
                                                                                    ? 'Duplicate'
                                                                                    : 'Has Duplicate'}
                                                                            </span>
                                                                        )}
                                                                </span>
                                                                <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100">
                                                                    ✎
                                                                </span>
                                                            </button>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                            <td className="sticky right-0 whitespace-nowrap bg-white px-4 py-2.5 text-right text-sm">
                                                <Link
                                                    className="font-medium text-[#1e4631] hover:underline"
                                                    href={route(
                                                        'workspaces.records.show',
                                                        [workspace.id, record.id]
                                                    )}
                                                >
                                                    View
                                                </Link>
                                                <Link
                                                    className="ml-3 font-medium text-[#1e4631] hover:underline"
                                                    href={route(
                                                        'workspaces.records.edit',
                                                        [workspace.id, record.id]
                                                    )}
                                                >
                                                    Edit
                                                </Link>
                                                <button
                                                    type="button"
                                                    className="ml-3 font-medium text-slate-600 hover:text-[#1e4631] hover:underline"
                                                    onClick={() =>
                                                        cloneRecord(record.id)
                                                    }
                                                >
                                                    Clone
                                                </button>
                                                <button
                                                    className="ml-3 font-medium text-red-700 hover:underline"
                                                    onClick={() =>
                                                        remove(record.id)
                                                    }
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                        );
                                    })}
                                    {records.data.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={
                                                    visibleFields.length + 2
                                                }
                                                className="p-12 text-center"
                                            >
                                                <p className="font-medium text-slate-900">
                                                    No matching records
                                                </p>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    Try another search or add a
                                                    record.
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                                {/* Live Excel-Style Formula Footer */}
                                {analytics.numeric_summaries.length > 0 &&
                                    records.data.length > 0 && (
                                        <tfoot className="border-t-2 border-slate-200 bg-slate-50">
                                            <tr>
                                                <td className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                                    fx
                                                </td>
                                                {visibleFields.map((field) => {
                                                    const summary =
                                                        numericSummaryMap[
                                                            field.key
                                                        ];
                                                    if (!summary) {
                                                        return (
                                                            <td
                                                                key={field.key}
                                                                className="px-4 py-2.5 text-xs text-slate-400"
                                                            >
                                                                —
                                                            </td>
                                                        );
                                                    }
                                                    return (
                                                        <td
                                                            key={field.key}
                                                            className="whitespace-nowrap px-4 py-2.5 text-xs tabular-nums text-slate-700"
                                                        >
                                                            <div className="font-semibold text-slate-900">
                                                                Σ{' '}
                                                                {formatNumber(
                                                                    summary.sum,
                                                                    summary.data_type
                                                                )}
                                                            </div>
                                                            <div className="text-[11px] text-slate-500">
                                                                Avg{' '}
                                                                {formatNumber(
                                                                    summary.avg,
                                                                    summary.data_type
                                                                )}{' '}
                                                                · Min{' '}
                                                                {formatNumber(
                                                                    summary.min,
                                                                    summary.data_type
                                                                )}
                                                            </div>
                                                        </td>
                                                    );
                                                })}
                                                <td className="sticky right-0 bg-slate-50 px-4 py-2.5 text-right text-[11px] font-medium text-slate-500">
                                                    Live Aggregations
                                                </td>
                                            </tr>
                                        </tfoot>
                                    )}
                            </table>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm text-slate-600">
                            <span>
                                Page {records.current_page} of{' '}
                                {records.last_page}
                            </span>
                            <div className="flex gap-1">
                                {records.links
                                    .filter((link) => link.url)
                                    .map((link) => (
                                        <Link
                                            key={link.label}
                                            href={link.url!}
                                            className={`rounded border px-3 py-1 ${
                                                link.active
                                                    ? 'border-[#1e4631] bg-[#eef5f0] font-semibold text-[#1e4631]'
                                                    : 'border-slate-200 hover:bg-slate-50'
                                            }`}
                                        >
                                            {link.label
                                                .replace(/&laquo;|&raquo;/g, '')
                                                .trim()}
                                        </Link>
                                    ))}
                            </div>
                        </div>
                    </section>
                )}

                {/* TAB 2: KANBAN BOARD (BEYOND EXCEL) */}
                {activeTab === 'kanban' && (
                    <section className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
                            <div>
                                <h2 className="font-semibold text-slate-900">
                                    Kanban Workflow Board
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Turn any spreadsheet column into an
                                    interactive status board — impossible in
                                    static Excel.
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Group by:
                                </label>
                                <select
                                    value={kanbanFieldKey}
                                    onChange={(e) =>
                                        setKanbanFieldKey(e.target.value)
                                    }
                                    className="rounded-lg border-slate-300 text-sm"
                                >
                                    {fields.map((f) => (
                                        <option key={f.key} value={f.key}>
                                            {f.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-4 overflow-x-auto pb-4">
                            {kanbanColumns.map((col) => (
                                <div
                                    key={col.label}
                                    className="flex w-80 shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-50"
                                >
                                    <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 rounded-t-xl">
                                        <span className="text-sm font-semibold text-slate-800">
                                            {col.label}
                                        </span>
                                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                                            {col.items.length}
                                        </span>
                                    </div>
                                    <div className="space-y-3 p-3">
                                        {col.items.map((item) => (
                                            <div
                                                key={item.id}
                                                className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-[#1e4631]/40"
                                            >
                                                <Link
                                                    href={route(
                                                        'workspaces.records.show',
                                                        [workspace.id, item.id]
                                                    )}
                                                    className="block text-sm font-semibold text-slate-900 hover:text-[#1e4631]"
                                                >
                                                    {item.data[
                                                        displayField?.key ?? ''
                                                    ] || `Record #${item.id}`}
                                                </Link>
                                                <div className="mt-2 space-y-1">
                                                    {fields
                                                        .filter(
                                                            (f) =>
                                                                f.key !==
                                                                    displayField?.key &&
                                                                f.key !==
                                                                    kanbanFieldKey
                                                        )
                                                        .slice(0, 3)
                                                        .map((f) => (
                                                            <div
                                                                key={f.key}
                                                                className="flex justify-between gap-2 text-xs"
                                                            >
                                                                <span className="text-slate-400">
                                                                    {f.label}:
                                                                </span>
                                                                <span className="truncate font-medium text-slate-700">
                                                                    {item.data[
                                                                        f.key
                                                                    ] || '—'}
                                                                </span>
                                                            </div>
                                                        ))}
                                                </div>
                                                {kanbanColumns.length > 1 && (
                                                    <div className="mt-3 border-t border-slate-100 pt-2">
                                                        <select
                                                            aria-label="Move card to column"
                                                            value={col.label}
                                                            onChange={(e) =>
                                                                moveKanbanCard(
                                                                    item.id,
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                            className="w-full rounded border-slate-200 py-1 text-xs text-slate-600"
                                                        >
                                                            {kanbanColumns.map(
                                                                (target) => (
                                                                    <option
                                                                        key={
                                                                            target.label
                                                                        }
                                                                        value={
                                                                            target.label
                                                                        }
                                                                    >
                                                                        Move to:{' '}
                                                                        {
                                                                            target.label
                                                                        }
                                                                    </option>
                                                                )
                                                            )}
                                                        </select>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* TAB 3: DATA ANALYSIS & GRAPHS */}
                {activeTab === 'analytics' && (
                    <AnalyticsGraphs
                        workspaceId={workspace.id}
                        fields={fields}
                        records={kanbanRecords}
                        analytics={analytics}
                        onDeduplicate={handleDeduplicate}
                        onDeleteRecord={remove}
                    />
                )}


                {/* TAB 4: DOMAIN & FORMULA STUDIO */}
                {activeTab === 'domain' && (
                    <DomainStudio
                        workspace={workspace}
                        fields={fields}
                        records={kanbanRecords}
                    />
                )}

                {/* TAB 5: AUDIT TRAIL (BEYOND EXCEL) */}
                {activeTab === 'audit' && (
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-200 px-5 py-4">
                            <h2 className="font-semibold text-slate-900">
                                Workspace Audit Trail
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Every create, inline edit, delete, and schema
                                change is recorded with user attribution.
                            </p>
                        </div>
                        {activityLogs.length === 0 ? (
                            <div className="p-10 text-center text-sm text-slate-500">
                                No activity logged yet. Edit a cell or add a
                                record to see live audit tracking.
                            </div>
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {activityLogs.map((log) => (
                                    <li
                                        key={log.id}
                                        className="flex items-start justify-between gap-4 px-5 py-4"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                                                    {log.action.replace(
                                                        '_',
                                                        ' '
                                                    )}
                                                </span>
                                                <span className="text-sm font-medium text-slate-900">
                                                    {log.summary}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">
                                                By {log.user_name} ·{' '}
                                                {new Date(
                                                    log.created_at
                                                ).toLocaleString()}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
