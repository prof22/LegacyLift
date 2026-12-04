import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import { Head, Link, router, useForm } from '@inertiajs/react';

interface Workspace {
    id: number;
    name: string;
    description: string | null;
    record_count: number;
    field_count: number;
    created_at: string;
    imported_at: string | null;
    source_filename: string | null;
    fields: {
        id: number;
        key: string;
        label: string;
        data_type: string;
        is_required: boolean;
        is_display: boolean;
        is_auto_increment?: boolean;
    }[];
    warnings: Record<string, { message?: string; count?: number }>;
    relationships: {
        source_key: string;
        target_key: string;
        type: string;
        confidence: string;
    }[];
}

interface Analytics {
    health_score: number;
    completeness_pct: number;
    duplicate_count: number;
}

interface ActivityLog {
    id: number;
    action: string;
    summary: string;
    user_name: string;
    created_at: string;
}

export default function WorkspaceShow({
    workspace,
    analytics,
    activityLogs,
}: {
    workspace: Workspace;
    analytics: Analytics;
    activityLogs: ActivityLog[];
}) {
    const settings = useForm({
        name: workspace.name,
        description: workspace.description ?? '',
    });

    const newField = useForm({
        label: '',
        data_type: 'text',
        is_required: false,
        is_auto_increment: false,
    });

    const saveSettings = (event: React.FormEvent) => {
        event.preventDefault();
        settings.patch(route('workspaces.update', workspace.id));
    };

    const submitNewField = (event: React.FormEvent) => {
        event.preventDefault();
        newField.post(route('workspaces.fields.store', workspace.id), {
            preserveScroll: true,
            onSuccess: () => newField.reset('label', 'is_required'),
        });
    };

    const remove = () => {
        if (
            window.confirm(
                `Delete ${workspace.name} and all its records?`
            )
        ) {
            router.delete(route('workspaces.destroy', workspace.id));
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-sm font-semibold text-slate-800">
                    {workspace.name}
                </h2>
            }
        >
            <Head title={workspace.name} />
            <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
                {/* Workspace Hero Card */}
                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                {workspace.name}
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
                                {workspace.description ||
                                    'Manage records imported into this workspace.'}
                            </p>
                            <p className="mt-3 text-xs text-slate-500">
                                {workspace.record_count.toLocaleString()}{' '}
                                records · {workspace.field_count} fields ·
                                Health {analytics.health_score}% (
                                {analytics.completeness_pct}% complete) ·
                                Created{' '}
                                {new Date(
                                    workspace.created_at
                                ).toLocaleDateString()}
                                {workspace.source_filename
                                    ? ` · Source: ${workspace.source_filename}`
                                    : ''}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <PrimaryButton
                                as="a"
                                href={route(
                                    'workspaces.records.index',
                                    workspace.id
                                )}
                                className="bg-[#1e4631] hover:bg-[#163625]"
                            >
                                Open Workspace Data
                            </PrimaryButton>
                            <SecondaryButton
                                as="a"
                                href={route('workspaces.report', workspace.id)}
                            >
                                Executive Report
                            </SecondaryButton>
                            <SecondaryButton
                                as="a"
                                href={route('workspaces.export', workspace.id)}
                            >
                                Export CSV
                            </SecondaryButton>
                            <SecondaryButton
                                as="a"
                                href={route('workspaces.export-json', workspace.id)}
                            >
                                Export JSON
                            </SecondaryButton>
                            <button
                                onClick={remove}
                                className="rounded-lg px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </section>

                {/* Settings */}
                <details className="rounded-xl border border-slate-200 bg-white shadow-sm">
                    <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-slate-900">
                        Workspace settings{' '}
                        <span className="ml-2 font-normal text-slate-500">
                            Edit name and description
                        </span>
                    </summary>
                    <form
                        onSubmit={saveSettings}
                        className="grid gap-4 border-t border-slate-200 p-6 md:grid-cols-2"
                    >
                        <label className="text-sm font-medium text-slate-700">
                            Workspace name
                            <input
                                value={settings.data.name}
                                onChange={(event) =>
                                    settings.setData('name', event.target.value)
                                }
                                className="mt-1 block w-full rounded-lg border-slate-300 text-sm"
                            />
                            {settings.errors.name && (
                                <span className="mt-1 block text-xs text-red-600">
                                    {settings.errors.name}
                                </span>
                            )}
                        </label>
                        <label className="text-sm font-medium text-slate-700">
                            Description
                            <textarea
                                value={settings.data.description}
                                onChange={(event) =>
                                    settings.setData(
                                        'description',
                                        event.target.value
                                    )
                                }
                                rows={2}
                                className="mt-1 block w-full rounded-lg border-slate-300 text-sm"
                            />
                            {settings.errors.description && (
                                <span className="mt-1 block text-xs text-red-600">
                                    {settings.errors.description}
                                </span>
                            )}
                        </label>
                        <div className="md:col-span-2">
                            <PrimaryButton
                                type="submit"
                                disabled={settings.processing}
                                className="bg-[#1e4631] hover:bg-[#163625]"
                            >
                                {settings.processing
                                    ? 'Saving…'
                                    : 'Save settings'}
                            </PrimaryButton>
                        </div>
                    </form>
                </details>

                {/* Application Fields + Schema Evolution */}
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                        <div>
                            <h2 className="font-semibold text-slate-900">
                                Application Schema ({workspace.fields.length}{' '}
                                fields)
                            </h2>
                            <p className="mt-0.5 text-sm text-slate-500">
                                Typed fields enforced across forms, inline
                                edits, and imports.
                            </p>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Field
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Type
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Required
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        List display
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Auto-Inc
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {workspace.fields.map((field) => (
                                    <tr key={field.key}>
                                        <td className="px-6 py-3">
                                            <p className="text-sm font-medium text-slate-900">
                                                {field.label}
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                {field.key}
                                            </p>
                                        </td>
                                        <td className="px-6 py-3">
                                            <span className="rounded bg-[#eef5f0] px-2 py-1 text-xs font-semibold text-[#1e4631]">
                                                {field.data_type}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-sm text-slate-600">
                                            {field.is_required ? 'Yes' : 'No'}
                                        </td>
                                        <td className="px-6 py-3 text-sm text-slate-600">
                                            {field.is_display ? 'Yes' : 'No'}
                                        </td>
                                        <td className="px-6 py-3 text-sm text-slate-600">
                                            {field.is_auto_increment ? 'Yes' : 'No'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Add New Field Form (Schema Evolution) */}
                    <form
                        onSubmit={submitNewField}
                        className="flex flex-wrap items-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4"
                    >
                        <div className="min-w-48 flex-1">
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Add New Field
                            </label>
                            <input
                                value={newField.data.label}
                                onChange={(e) =>
                                    newField.setData('label', e.target.value)
                                }
                                placeholder="e.g. Assigned Manager"
                                required
                                className="w-full rounded-lg border-slate-300 text-sm"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Data Type
                            </label>
                            <select
                                value={newField.data.data_type}
                                onChange={(e) =>
                                    newField.setData(
                                        'data_type',
                                        e.target.value
                                    )
                                }
                                className="rounded-lg border-slate-300 text-sm"
                            >
                                <option value="text">text</option>
                                <option value="number">number</option>
                                <option value="currency">currency</option>
                                <option value="date">date</option>
                                <option value="email">email</option>
                                <option value="boolean">boolean</option>
                            </select>
                        </div>
                        <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
                            <input
                                type="checkbox"
                                checked={newField.data.is_required}
                                onChange={(e) =>
                                    newField.setData(
                                        'is_required',
                                        e.target.checked
                                    )
                                }
                                className="rounded border-slate-300 text-[#1e4631] focus:ring-[#1e4631]"
                            />
                            Required
                        </label>
                        <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
                            <input
                                type="checkbox"
                                checked={newField.data.is_auto_increment}
                                onChange={(e) =>
                                    newField.setData(
                                        'is_auto_increment',
                                        e.target.checked
                                    )
                                }
                                className="rounded border-slate-300 text-[#1e4631] focus:ring-[#1e4631]"
                            />
                            Auto-Inc
                        </label>
                        <PrimaryButton
                            type="submit"
                            disabled={newField.processing}
                            className="bg-[#1e4631] hover:bg-[#163625]"
                        >
                            + Add Field
                        </PrimaryButton>
                    </form>
                </section>

                {/* Warnings & Relationships */}
                <div className="grid gap-6 md:grid-cols-2">
                    {Object.keys(workspace.warnings).length > 0 && (
                        <section className="rounded-xl border border-amber-200 bg-amber-50 p-6">
                            <h3 className="font-semibold text-amber-900">
                                Data quality notes
                            </h3>
                            <ul className="mt-2 list-disc pl-5 text-sm text-amber-800">
                                {Object.values(workspace.warnings).map(
                                    (warning, index) => (
                                        <li key={index}>
                                            {warning.message ||
                                                'Review this data quality warning.'}
                                        </li>
                                    )
                                )}
                            </ul>
                        </section>
                    )}

                    {workspace.relationships.length > 0 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h3 className="font-semibold text-slate-900">
                                Detected relationships
                            </h3>
                            <ul className="mt-3 space-y-2 text-sm text-slate-600">
                                {workspace.relationships.map(
                                    (relation, index) => (
                                        <li key={index}>
                                            <strong>
                                                {relation.source_key}
                                            </strong>{' '}
                                            references{' '}
                                            <strong>
                                                {relation.target_key}
                                            </strong>{' '}
                                            · {relation.confidence} confidence
                                        </li>
                                    )
                                )}
                            </ul>
                        </section>
                    )}
                </div>

                {/* Recent Audit Activity */}
                {activityLogs.length > 0 && (
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-200 px-6 py-4">
                            <h3 className="font-semibold text-slate-900">
                                Recent Audit Trail
                            </h3>
                        </div>
                        <ul className="divide-y divide-slate-100">
                            {activityLogs.slice(0, 6).map((log) => (
                                <li
                                    key={log.id}
                                    className="flex items-center justify-between px-6 py-3 text-sm"
                                >
                                    <span className="text-slate-800">
                                        {log.summary}
                                    </span>
                                    <span className="text-xs text-slate-400">
                                        {log.user_name} ·{' '}
                                        {new Date(
                                            log.created_at
                                        ).toLocaleDateString()}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <Link
                    href={route('workspaces.index')}
                    className="inline-block text-sm font-medium text-[#1e4631] hover:underline"
                >
                    ← Back to workspaces
                </Link>
            </div>
        </AuthenticatedLayout>
    );
}
