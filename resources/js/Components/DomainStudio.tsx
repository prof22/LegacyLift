import PrimaryButton from '@/Components/PrimaryButton';
import { router } from '@inertiajs/react';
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

interface DomainStudioProps {
    workspace: {
        id: number;
        name: string;
        domain?: string;
        domain_config?: Record<string, unknown>;
    };
    fields: Field[];
    records: RecordRow[];
}

function safeEvalClient(expr: string, row: Record<string, string | null>): number {
    try {
        // Replace identifiers with numeric values from row
        const replaced = expr.replace(/[a-zA-Z_][a-zA-Z0-9_]*/g, (ident) => {
            const raw = String(row[ident] ?? '0').replace(/[,$€£\s]/g, '');
            const num = Number(raw);
            return Number.isFinite(num) ? String(num) : '0';
        });
        // Allow only digits, decimal points, whitespace, parentheses, and + - * /
        if (!/^[0-9+\-*/().\s]+$/.test(replaced)) return 0;
        // eslint-disable-next-line no-new-func
        const val = Function(`"use strict"; return (${replaced})`)();
        return typeof val === 'number' && Number.isFinite(val)
            ? Math.round(val * 100) / 100
            : 0;
    } catch {
        return 0;
    }
}

function computeClientGrade(score: number, scale: string): string {
    const tiers = scale
        .split(',')
        .map((part) => {
            const [g, m] = part.split(':').map((s) => s.trim());
            const lower = (m ?? '').split('-')[0].trim();
            return { grade: g, min: Number(lower) };
        })
        .filter((t) => t.grade && Number.isFinite(t.min))
        .sort((a, b) => b.min - a.min);
    for (const t of tiers) {
        if (score >= t.min) return t.grade;
    }
    return tiers[tiers.length - 1]?.grade ?? 'N/A';
}

export default function DomainStudio({
    workspace,
    fields,
    records,
}: DomainStudioProps) {
    const [domain, setDomain] = useState<string>(workspace.domain || 'general');
    const cfg = (
        workspace.domain_config && !Array.isArray(workspace.domain_config)
            ? workspace.domain_config
            : {}
    ) as Record<string, unknown>;

    const displayField = fields.find((f) => f.is_display) ?? fields[0];
    const numericFields = fields.filter((f) =>
        ['number', 'currency'].includes(f.data_type)
    );
    const fieldKeySet = useMemo(
        () => new Set(fields.map((f) => f.key)),
        [fields]
    );

    const smartDefaultFormula = useMemo(() => {
        if (typeof cfg.formula === 'string' && cfg.formula.trim()) {
            return cfg.formula;
        }
        if (fieldKeySet.has('ca_score') && fieldKeySet.has('exam_score')) {
            return 'ca_score * 0.3 + exam_score * 0.7';
        }
        if (fieldKeySet.has('tuition_fee') && fieldKeySet.has('amount_paid')) {
            return 'tuition_fee - amount_paid';
        }
        if (fieldKeySet.has('stock_qty') && fieldKeySet.has('unit_price')) {
            return 'stock_qty * unit_price';
        }
        if (fieldKeySet.has('qty_sold') && fieldKeySet.has('unit_price')) {
            return 'qty_sold * unit_price';
        }
        if (fieldKeySet.has('nights') && fieldKeySet.has('nightly_rate')) {
            return 'nights * nightly_rate';
        }
        if (fieldKeySet.has('monthly_rent') && fieldKeySet.has('amount_paid')) {
            return 'monthly_rent - amount_paid';
        }
        if (fieldKeySet.has('credit') && fieldKeySet.has('debit')) {
            return 'credit - debit';
        }
        if (numericFields.length >= 2) {
            return `${numericFields[0].key} + ${numericFields[1].key}`;
        }
        if (numericFields.length === 1) {
            return numericFields[0].key;
        }
        return '';
    }, [cfg.formula, fieldKeySet, numericFields]);

    const [expression, setExpression] = useState<string>(smartDefaultFormula);
    const [targetLabel, setTargetLabel] = useState<string>(
        fieldKeySet.has('ca_score')
            ? 'Final Score'
            : fieldKeySet.has('tuition_fee')
              ? 'Outstanding Balance'
              : domain === 'business'
                ? 'Total Value'
                : domain === 'cooperative'
                  ? 'Net Balance'
                  : domain === 'hospitality'
                    ? 'Stay Revenue'
                    : domain === 'realestate'
                      ? 'Rent Arrears'
                      : 'Computed Result'
    );
    const [gradeScale, setGradeScale] = useState<string>(
        (cfg.grade_scale as string) || 'A:70, B:60, C:50, D:40, E:30, F:0'
    );
    const [saveGrade, setSaveGrade] = useState<boolean>(
        domain === 'school' && fieldKeySet.has('ca_score')
    );
    const [lowStockThreshold, setLowStockThreshold] = useState<number>(
        Number(cfg.low_stock_threshold ?? 15)
    );
    const [computing, setComputing] = useState(false);

    const unknownIdentifiers = useMemo(() => {
        if (!expression.trim()) return [];
        const matches = expression.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) ?? [];
        return Array.from(new Set(matches.filter((m) => !fieldKeySet.has(m))));
    }, [expression, fieldKeySet]);

    const switchDomain = (nextDomain: string) => {
        setDomain(nextDomain);
        if (nextDomain === 'school') {
            setTargetLabel('Final Score');
            setSaveGrade(true);
            if (!expression) setExpression('ca_score * 0.3 + exam_score * 0.7');
        } else if (nextDomain === 'business') {
            setTargetLabel('Stock Value');
            setSaveGrade(false);
            if (!expression) setExpression('stock_qty * unit_price');
        } else if (nextDomain === 'cooperative') {
            setTargetLabel('Net Balance');
            setSaveGrade(false);
            if (!expression) setExpression('credit - debit');
        } else if (nextDomain === 'hospitality') {
            setTargetLabel('Stay Revenue');
            setSaveGrade(false);
            if (!expression) setExpression('nights * nightly_rate');
        } else if (nextDomain === 'realestate') {
            setTargetLabel('Rent Arrears');
            setSaveGrade(false);
            if (!expression) setExpression('monthly_rent - amount_paid');
        }
        router.patch(
            route('workspaces.domain-config', workspace.id),
            { domain: nextDomain },
            { preserveScroll: true }
        );
    };

    const applyFormulaToWorkspace = () => {
        if (!expression.trim() || !targetLabel.trim() || computing) return;
        setComputing(true);
        router.post(
            route('workspaces.compute-formula', workspace.id),
            {
                expression: expression.trim(),
                target_label: targetLabel.trim(),
                grade_scale: gradeScale,
                save_grade: saveGrade,
            },
            {
                preserveScroll: true,
                onFinish: () => setComputing(false),
            }
        );
    };

    // Live formula preview + ranking
    const formulaPreview = useMemo(() => {
        if (!expression.trim()) return [];
        const rows = records.map((r) => {
            const val = safeEvalClient(expression, r.data);
            return {
                id: r.id,
                title: String(
                    r.data[displayField?.key ?? ''] ?? `Record #${r.id}`
                ),
                value: val,
                grade: saveGrade ? computeClientGrade(val, gradeScale) : null,
            };
        });
        const sorted = [...rows].sort((a, b) => b.value - a.value);
        const rankMap = new Map<number, number>();
        sorted.forEach((item, idx) => rankMap.set(item.id, idx + 1));
        return rows.map((r) => ({ ...r, rank: rankMap.get(r.id) ?? 0 }));
    }, [expression, records, displayField, saveGrade, gradeScale]);

    const schoolStats = useMemo(() => {
        if (formulaPreview.length === 0) return null;
        const vals = formulaPreview.map((r) => r.value);
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
        const passCount = vals.filter((v) => v >= 40).length;
        return {
            avg: Math.round(avg * 100) / 100,
            max: Math.max(...vals),
            min: Math.min(...vals),
            passRate: Math.round((passCount / vals.length) * 100),
        };
    }, [formulaPreview]);

    // Cooperative AGM summary
    const coopSummary = useMemo(() => {
        const creditKey =
            fields.find((f) => f.key.includes('credit'))?.key ?? '';
        const debitKey = fields.find((f) => f.key.includes('debit'))?.key ?? '';
        const auditKey =
            fields.find((f) => f.key.includes('audit'))?.key ?? '';

        let totalCredit = 0;
        let totalDebit = 0;
        let verified = 0;
        let pending = 0;
        let flagged = 0;

        for (const r of records) {
            if (creditKey) {
                const c = Number(
                    String(r.data[creditKey] ?? '0').replace(/[,$€£\s]/g, '')
                );
                if (Number.isFinite(c)) totalCredit += c;
            }
            if (debitKey) {
                const d = Number(
                    String(r.data[debitKey] ?? '0').replace(/[,$€£\s]/g, '')
                );
                if (Number.isFinite(d)) totalDebit += d;
            }
            if (auditKey) {
                const st = String(r.data[auditKey] ?? '').toLowerCase();
                if (st.includes('verified')) verified++;
                else if (st.includes('flag')) flagged++;
                else pending++;
            }
        }

        return {
            totalCredit,
            totalDebit,
            netBalance: totalCredit - totalDebit,
            verified,
            pending,
            flagged,
        };
    }, [records, fields]);

    // Business low stock alerts
    const lowStockItems = useMemo(() => {
        const qtyField = fields.find(
            (f) =>
                f.key.includes('qty') ||
                f.key.includes('stock') ||
                f.key.includes('quantity')
        );
        if (!qtyField) return [];
        return records.filter((r) => {
            const val = Number(
                String(r.data[qtyField.key] ?? '').replace(/[,$€£\s]/g, '')
            );
            return Number.isFinite(val) && val <= lowStockThreshold;
        });
    }, [records, fields, lowStockThreshold]);

    // Health ward summary
    const healthSummary = useMemo(() => {
        const wardField = fields.find((f) => f.key.includes('ward'));
        const statusField = fields.find((f) => f.key.includes('status'));
        const wardCounts: Record<string, number> = {};
        const attentionNeeded: RecordRow[] = [];

        for (const r of records) {
            if (wardField) {
                const w = String(r.data[wardField.key] ?? 'Unassigned');
                wardCounts[w] = (wardCounts[w] ?? 0) + 1;
            }
            if (statusField) {
                const s = String(r.data[statusField.key] ?? '').toLowerCase();
                if (s.includes('observation') || s.includes('treatment')) {
                    attentionNeeded.push(r);
                }
            }
        }

        return {
            wards: Object.entries(wardCounts),
            attentionNeeded,
        };
    }, [records, fields]);

    // Real Estate Rent Roll summary
    const realEstateSummary = useMemo(() => {
        const rentField = fields.find((f) => f.key.includes('rent'));
        const paidField = fields.find((f) => f.key.includes('paid'));
        let totalRent = 0;
        let totalPaid = 0;
        const overdueTenants: RecordRow[] = [];

        for (const r of records) {
            const rent = rentField
                ? Number(String(r.data[rentField.key] ?? '0').replace(/[,$€£\s]/g, ''))
                : 0;
            const paid = paidField
                ? Number(String(r.data[paidField.key] ?? '0').replace(/[,$€£\s]/g, ''))
                : 0;
            if (Number.isFinite(rent)) totalRent += rent;
            if (Number.isFinite(paid)) totalPaid += paid;
            if (Number.isFinite(rent) && Number.isFinite(paid) && rent - paid > 0) {
                overdueTenants.push(r);
            }
        }
        const collectionPct = totalRent > 0 ? Math.round((totalPaid / totalRent) * 100) : 100;
        return { totalRent, totalPaid, arrears: totalRent - totalPaid, collectionPct, overdueTenants };
    }, [records, fields]);

    // Hospitality Occupancy & Revenue summary
    const hospitalitySummary = useMemo(() => {
        const nightsField = fields.find((f) => f.key.includes('night'));
        const rateField = fields.find((f) => f.key.includes('rate'));
        const statusField = fields.find((f) => f.key.includes('status'));
        let totalRevenue = 0;
        let checkedIn = 0;
        let confirmed = 0;

        for (const r of records) {
            const n = nightsField ? Number(String(r.data[nightsField.key] ?? '0').replace(/[,$€£\s]/g, '')) : 0;
            const rate = rateField ? Number(String(r.data[rateField.key] ?? '0').replace(/[,$€£\s]/g, '')) : 0;
            if (Number.isFinite(n) && Number.isFinite(rate)) totalRevenue += n * rate;
            const st = statusField ? String(r.data[statusField.key] ?? '').toLowerCase() : '';
            if (st.includes('checked in')) checkedIn++;
            if (st.includes('confirmed')) confirmed++;
        }
        return { totalRevenue, checkedIn, confirmed };
    }, [records, fields]);

    return (
        <div className="space-y-6">
            {/* Domain Mode Selector */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Industry Mode &amp; Custom Computation Studio
                        </h2>
                        <p className="text-xs text-slate-500">
                            Tailor LegacyLift to your organisation&apos;s
                            workflow—School results, Small Business inventory,
                            Cooperative AGM audits, or Healthcare operations.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {[
                            ['school', 'School / Results'],
                            ['business', 'Small Business'],
                            ['cooperative', 'Cooperative / AGM'],
                            ['health', 'Healthcare'],
                            ['hospitality', 'Hospitality'],
                            ['realestate', 'Real Estate'],
                            ['general', 'General'],
                        ].map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => switchDomain(id)}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                    domain === id
                                        ? 'border-[#1e4631] bg-[#1e4631] text-white'
                                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* DOMAIN-SPECIFIC TOOLKITS */}
            {domain === 'cooperative' && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                        <div>
                            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e4631]">
                                Cooperative Society AGM &amp; Audit Summary
                            </h3>
                            <p className="text-xs text-slate-500">
                                Live Credit/Debit reconciliation and audit
                                verification status for Annual General Meetings.
                            </p>
                        </div>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-4">
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                            <p className="text-xs font-medium text-emerald-800">
                                Total Credits (Inflow)
                            </p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-900">
                                {coopSummary.totalCredit.toLocaleString(
                                    undefined,
                                    { minimumFractionDigits: 2 }
                                )}
                            </p>
                        </div>
                        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
                            <p className="text-xs font-medium text-rose-800">
                                Total Debits (Outflow)
                            </p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-rose-900">
                                {coopSummary.totalDebit.toLocaleString(
                                    undefined,
                                    { minimumFractionDigits: 2 }
                                )}
                            </p>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs font-medium text-slate-600">
                                Net Cooperative Balance
                            </p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                                {coopSummary.netBalance.toLocaleString(
                                    undefined,
                                    { minimumFractionDigits: 2 }
                                )}
                            </p>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs font-medium text-slate-600">
                                Audit Readiness
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-900">
                                {coopSummary.verified} Verified ·{' '}
                                {coopSummary.pending} Pending ·{' '}
                                <span className="text-rose-700">
                                    {coopSummary.flagged} Flagged
                                </span>
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {domain === 'business' && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                        <div>
                            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e4631]">
                                Small Business Reorder &amp; Stock Alerts
                            </h3>
                            <p className="text-xs text-slate-500">
                                Automatically flags items at or below your
                                minimum stock threshold.
                            </p>
                        </div>
                        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                            Threshold ≤
                            <input
                                type="number"
                                value={lowStockThreshold}
                                onChange={(e) =>
                                    setLowStockThreshold(Number(e.target.value))
                                }
                                className="w-20 rounded-lg border-slate-300 py-1 text-xs"
                            />
                        </label>
                    </div>
                    {lowStockItems.length === 0 ? (
                        <p className="mt-4 text-xs text-slate-500">
                            All items are above the threshold of{' '}
                            {lowStockThreshold}.
                        </p>
                    ) : (
                        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {lowStockItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs"
                                >
                                    <p className="font-semibold text-amber-950">
                                        {item.data[displayField?.key ?? ''] ||
                                            `Record #${item.id}`}
                                    </p>
                                    <p className="mt-1 text-amber-800">
                                        {Object.entries(item.data)
                                            .slice(1, 4)
                                            .map(([k, v]) => `${k}: ${v}`)
                                            .join(' · ')}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {domain === 'health' && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e4631]">
                        Healthcare Ward &amp; Patient Triage Overview
                    </h3>
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Ward Caseload
                            </p>
                            <div className="mt-3 space-y-2">
                                {healthSummary.wards.map(([ward, count]) => (
                                    <div
                                        key={ward}
                                        className="flex justify-between text-xs font-medium text-slate-700"
                                    >
                                        <span>{ward}</span>
                                        <span className="font-bold text-[#1e4631]">
                                            {count} patient(s)
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-amber-900">
                                Active Care / Observation (
                                {healthSummary.attentionNeeded.length})
                            </p>
                            <ul className="mt-2 space-y-1 text-xs text-amber-900">
                                {healthSummary.attentionNeeded
                                    .slice(0, 5)
                                    .map((p) => (
                                        <li key={p.id}>
                                            •{' '}
                                            <strong>
                                                {p.data[
                                                    displayField?.key ?? ''
                                                ] || `#${p.id}`}
                                            </strong>{' '}
                                            — {p.data.ward || ''} (
                                            {p.data.status || ''})
                                        </li>
                                    ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {domain === 'hospitality' && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e4631]">
                        Hospitality Occupancy &amp; Stay Revenue
                    </h3>
                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                            <p className="text-xs font-medium text-emerald-800">Projected Stay Revenue</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-900">
                                {hospitalitySummary.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </p>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs font-medium text-slate-600">Checked In</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{hospitalitySummary.checkedIn}</p>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs font-medium text-slate-600">Confirmed Arrivals</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{hospitalitySummary.confirmed}</p>
                        </div>
                    </div>
                </div>
            )}

            {domain === 'realestate' && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e4631]">
                        Real Estate Rent Collection &amp; Arrears
                    </h3>
                    <div className="mt-4 grid gap-4 sm:grid-cols-4">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs font-medium text-slate-600">Expected Rent</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                                {realEstateSummary.totalRent.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </p>
                        </div>
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                            <p className="text-xs font-medium text-emerald-800">Rent Collected ({realEstateSummary.collectionPct}%)</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-900">
                                {realEstateSummary.totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </p>
                        </div>
                        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
                            <p className="text-xs font-medium text-rose-800">Outstanding Arrears</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-rose-900">
                                {realEstateSummary.arrears.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </p>
                        </div>
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                            <p className="text-xs font-medium text-amber-800">Units with Balance</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-900">{realEstateSummary.overdueTenants.length}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* CUSTOM FORMULA & RESULT COMPUTATION ENGINE (ALL MODES) */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="border-b border-slate-200 pb-4">
                    <h3 className="text-base font-bold text-slate-900">
                        {domain === 'school'
                            ? 'Custom Student Result & Grading Pattern Engine'
                            : 'Custom Formula & Computed Column Engine'}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Enter any arithmetic computing pattern using your
                        workspace field keys (e.g.{' '}
                        <code className="rounded bg-slate-100 px-1 py-0.5">
                            ca_score * 0.3 + exam_score * 0.7
                        </code>
                        ). Preview live results and save directly into your
                        workspace.
                    </p>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                            Computing Pattern (Formula)
                        </label>
                        <input
                            value={expression}
                            onChange={(e) => setExpression(e.target.value)}
                            placeholder="e.g. ca_score * 0.3 + exam_score * 0.7"
                            className="mt-1 w-full rounded-lg border-slate-300 font-mono text-sm"
                        />
                        {unknownIdentifiers.length > 0 && (
                            <p className="mt-1.5 text-xs font-medium text-amber-700">
                                Unknown field(s):{' '}
                                {unknownIdentifiers.join(', ')} — click a field
                                chip below to insert valid columns.
                            </p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            <span className="text-[11px] text-slate-400">
                                Insert field:
                            </span>
                            {numericFields.map((f) => (
                                <button
                                    key={f.key}
                                    type="button"
                                    onClick={() =>
                                        setExpression((prev) =>
                                            prev ? `${prev} ${f.key}` : f.key
                                        )
                                    }
                                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-[#1e4631] hover:bg-[#eef5f0]"
                                >
                                    {f.key}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                                Output Column Name
                            </label>
                            <input
                                value={targetLabel}
                                onChange={(e) => setTargetLabel(e.target.value)}
                                placeholder="e.g. Final Score"
                                className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                                Grade Scale (Optional)
                            </label>
                            <input
                                value={gradeScale}
                                onChange={(e) => setGradeScale(e.target.value)}
                                placeholder="A:70, B:60, C:50, D:40, E:30, F:0"
                                className="mt-1 w-full rounded-lg border-slate-300 font-mono text-xs"
                            />
                            <p className="mt-1 text-[11px] text-slate-400">
                                Min score or range: A:70-100, B:60-69, C:50-59, D:40-49, E:30-39, F:0-29
                            </p>
                        </div>
                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 sm:col-span-2">
                            <input
                                type="checkbox"
                                checked={saveGrade}
                                onChange={(e) => setSaveGrade(e.target.checked)}
                                className="rounded border-slate-300 text-[#1e4631] focus:ring-[#1e4631]"
                            />
                            Also compute &amp; save Grade column (A–F: 70/60/50/40/30/0)
                        </label>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                    {domain === 'school' && schoolStats ? (
                        <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                            <span>
                                Class Avg:{' '}
                                <strong className="text-slate-900">
                                    {schoolStats.avg}
                                </strong>
                            </span>
                            <span>
                                Highest:{' '}
                                <strong className="text-emerald-700">
                                    {schoolStats.max}
                                </strong>
                            </span>
                            <span>
                                Lowest:{' '}
                                <strong className="text-rose-700">
                                    {schoolStats.min}
                                </strong>
                            </span>
                            <span>
                                Pass Rate (≥40):{' '}
                                <strong className="text-slate-900">
                                    {schoolStats.passRate}%
                                </strong>
                            </span>
                        </div>
                    ) : (
                        <span className="text-xs text-slate-500">
                            Previewing {Math.min(10, formulaPreview.length)} of{' '}
                            {formulaPreview.length} record(s)
                        </span>
                    )}
                    <PrimaryButton
                        type="button"
                        disabled={computing || !expression.trim()}
                        onClick={applyFormulaToWorkspace}
                    >
                        {computing
                            ? 'Computing…'
                            : 'Compute & Save to Workspace'}
                    </PrimaryButton>
                </div>

                {/* Live Computed Preview Table */}
                {formulaPreview.length > 0 && (
                    <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                        <table className="min-w-full divide-y divide-slate-200 text-xs">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="px-4 py-2.5 text-left font-semibold uppercase tracking-wider text-slate-500">
                                        Rank
                                    </th>
                                    <th className="px-4 py-2.5 text-left font-semibold uppercase tracking-wider text-slate-500">
                                        Record
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold uppercase tracking-wider text-slate-500">
                                        {targetLabel || 'Result'}
                                    </th>
                                    {saveGrade && (
                                        <th className="px-4 py-2.5 text-center font-semibold uppercase tracking-wider text-slate-500">
                                            Grade
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {formulaPreview.slice(0, 10).map((row) => (
                                    <tr key={row.id}>
                                        <td className="px-4 py-2 font-semibold tabular-nums text-slate-500">
                                            #{row.rank}
                                        </td>
                                        <td className="px-4 py-2 font-medium text-slate-900">
                                            {row.title}
                                        </td>
                                        <td className="px-4 py-2 text-right font-bold tabular-nums text-[#1e4631]">
                                            {row.value.toLocaleString(
                                                undefined,
                                                { maximumFractionDigits: 2 }
                                            )}
                                        </td>
                                        {saveGrade && (
                                            <td className="px-4 py-2 text-center">
                                                <span className="rounded-full bg-[#eef5f0] px-2 py-0.5 font-bold text-[#1e4631]">
                                                    {row.grade}
                                                </span>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
