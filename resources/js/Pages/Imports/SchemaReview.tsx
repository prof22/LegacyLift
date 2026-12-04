import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import EmptyState from '@/Components/EmptyState';
import StatCard from '@/Components/StatCard';
import Checkbox from '@/Components/Checkbox';
import { Head, useForm, usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';
type DataType = 'text' | 'number' | 'currency' | 'date' | 'boolean' | 'email' | 'phone';

interface Field {
    key: string;
    label: string;
    data_type: DataType;
    confidence: string;
    explanation: string;
    is_required: boolean;
    is_display: boolean;
    is_auto_increment: boolean;
}

export default function ImportSchemaReview() {
    const { import: importData, flash, fields: initialFields, relationships } = usePage().props as unknown as {
        import: {
            id: number;
            original_filename: string;
            rows: Record<string, string>[];
            all_rows: Record<string, string>[];
            original_headers: string[];
            headers: string[];
            total_rows: number;
            warnings: Record<string, { message?: string }>;
        };
        fields: Field[];
        relationships: { source_key: string; target_key: string; type: 'belongs_to' | 'has_many'; confidence: string }[];
        flash?: { success?: string; error?: string };
    };

    const [fields, setFields] = useState<Field[]>(
        initialFields.map((f) => ({ ...f, is_auto_increment: Boolean(f.is_auto_increment) }))
    );
    const [localError, setLocalError] = useState<string | null>(null);
    const workspaceNameRef = useRef<HTMLInputElement>(null);

    const { data, setData, post, processing, errors } = useForm({
        import_id: importData.id,
        workspace_name: '',
        workspace_description: '',
        fields: fields,
        relationships,
    });

    const handleFieldChange = (index: number, field: Partial<Field>) => {
        const newFields = [...fields];
        newFields[index] = { ...newFields[index], ...field };
        setFields(newFields);
        setData('fields', newFields);
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedName = data.workspace_name.trim();
        if (trimmedName.length < 3) {
            const msg =
                trimmedName.length === 0
                    ? 'Please enter a Workspace Name before generating your workspace.'
                    : 'Workspace Name must be at least 3 characters.';
            setLocalError(msg);
            workspaceNameRef.current?.focus();
            workspaceNameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        setLocalError(null);
        post(route('workspaces.store'), {
            preserveScroll: true,
        });
    };

    const allErrorMessages = [
        ...(localError ? [localError] : []),
        ...Object.values(errors ?? {}),
    ];

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Review Schema
                </h2>
            }
        >
            <Head title="Review Schema" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
                    {/* Success/Error Messages */}
                    {flash?.success && (
                        <div className="mb-6 rounded-lg bg-green-50 p-4 text-sm text-green-800 border border-green-200">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-800 border border-red-200">
                            {flash.error}
                        </div>
                    )}
                    {allErrorMessages.length > 0 && (
                        <div
                            role="alert"
                            className="mb-6 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800 shadow-sm"
                        >
                            <p className="font-semibold">
                                Unable to generate workspace — please fix the following:
                            </p>
                            <ul className="mt-1 list-disc pl-5">
                                {allErrorMessages.map((msg, idx) => (
                                    <li key={idx}>{msg}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* File Info */}
                    <div className="mb-6 rounded-lg border border-gray-200 bg-white p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">
                                    {importData.original_filename}
                                </h3>
                                <p className="mt-1 text-sm text-gray-500">
                                    {importData.total_rows} rows in {fields.length} columns
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <SecondaryButton as="a" href={route('imports.create')}>
                                    Choose Different File
                                </SecondaryButton>
                            </div>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="mb-8 grid gap-6 sm:grid-cols-3">
                        <StatCard
                            title="Total Rows"
                            value={importData.total_rows}
                            description="Rows to import"
                        />
                        <StatCard
                            title="Columns"
                            value={fields.length}
                            description="Detected fields"
                        />
                        <StatCard
                            title="Data Quality"
                            value={Object.keys(importData.warnings).length ? 'Review' : 'Analyzed'}
                            variant={Object.keys(importData.warnings).length ? 'default' : 'success'}
                            description={`${Object.keys(importData.warnings).length} quality warnings`}
                        />
                    </div>

                    {/* Workspace Info */}
                    <div className="mb-6 rounded-lg border border-gray-200 bg-white p-6">
                        <h3 className="text-lg font-semibold text-gray-900">Workspace Settings</h3>
                        <p className="mt-1 text-sm text-gray-500">Configure your workspace name and description</p>

                        <div className="mt-4 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Workspace Name *
                                </label>
                                <input
                                    ref={workspaceNameRef}
                                    type="text"
                                    value={data.workspace_name}
                                    onChange={(e) => {
                                        setData('workspace_name', e.target.value);
                                        if (localError && e.target.value.trim().length >= 3) {
                                            setLocalError(null);
                                        }
                                    }}
                                    className={`mt-1 block w-full rounded-md shadow-sm focus:border-[#1e4631] focus:ring-[#1e4631] sm:text-sm ${
                                        localError || errors?.workspace_name
                                            ? 'border-red-400 bg-red-50/40'
                                            : 'border-gray-300'
                                    }`}
                                    placeholder="e.g., Customer Records, Inventory, etc."
                                />
                                {(localError || errors?.workspace_name) && (
                                    <p className="mt-1 text-sm font-medium text-red-600">
                                        {localError || errors.workspace_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Description
                                </label>
                                <textarea
                                    value={data.workspace_description}
                                    onChange={(e) => setData('workspace_description', e.target.value)}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                                    rows={3}
                                    placeholder="Optional description of this workspace"
                                />
                                {errors?.workspace_description && (
                                    <p className="mt-1 text-sm text-red-600">{errors.workspace_description}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Field Mapping */}
                    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
                        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-medium text-gray-900">Field Configuration</h3>
                                <p className="text-sm text-gray-500">
                                    Edit field names, types, and settings
                                </p>
                            </div>
                        </div>

                        {fields.length === 0 ? (
                            <div className="p-6">
                                <EmptyState
                                    title="No data to display"
                                    description="Please upload a valid spreadsheet with data."
                                    actionLabel="Upload File"
                                    actionHref={route('imports.create')}
                                />
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Original Header
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Field Name
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Type
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Required
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Display Field
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Auto-Inc
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Confidence
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200 bg-white">
                                        {fields.map((field, index) => (
                                            <tr key={index}>
                                                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                                                    <div className="font-medium">{importData.original_headers[importData.headers.indexOf(field.key)] || field.key}</div>
                                                    <div className="text-xs text-gray-400">{field.key}</div>
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <input
                                                        type="text"
                                                        value={field.label}
                                                        onChange={(e) => handleFieldChange(index, { label: e.target.value })}
                                                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <select
                                                        value={field.data_type}
                                                        onChange={(e) =>
                                                            handleFieldChange(index, { data_type: e.target.value as DataType })
                                                        }
                                                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                                                    >
                                                        <option value="text">Text</option>
                                                        <option value="number">Number</option>
                                                        <option value="currency">Currency</option>
                                                        <option value="date">Date</option>
                                                        <option value="boolean">Boolean</option>
                                                        <option value="email">Email</option>
                                                        <option value="phone">Phone</option>
                                                    </select>
                                                    <p className="mt-1 max-w-[220px] whitespace-normal text-xs text-gray-500" title={field.explanation}>{field.explanation}</p>
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <Checkbox
                                                        checked={field.is_required}
                                                        onChange={(e) =>
                                                            handleFieldChange(index, { is_required: e.target.checked })
                                                        }
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <Checkbox
                                                        checked={field.is_display}
                                                        onChange={(e) =>
                                                            handleFieldChange(index, { is_display: e.target.checked })
                                                        }
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <Checkbox
                                                        checked={field.is_auto_increment}
                                                        onChange={(e) =>
                                                            handleFieldChange(index, { is_auto_increment: e.target.checked })
                                                        }
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <span
                                                        className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                                                            field.confidence === 'high'
                                                                ? 'bg-green-100 text-green-800'
                                                                : field.confidence === 'medium'
                                                                ? 'bg-yellow-100 text-yellow-800'
                                                                : 'bg-gray-100 text-gray-800'
                                                        }`}
                                                    >
                                                        {field.confidence}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="mt-6 rounded-lg border border-gray-200 bg-white p-6">
                        <h3 className="text-lg font-medium text-gray-900">Possible relationships</h3>
                        <p className="mt-1 text-sm text-gray-500">Candidate links inferred from matching identifier columns. This single-sheet analysis cannot confirm separate business entities.</p>
                        {relationships.length === 0 ? <p className="mt-4 text-sm text-gray-500">No likely relationships detected. Links are only suggested when this file contains a matching identifier pair.</p> : <ul className="mt-4 space-y-2">{relationships.map((relationship, index) => <li key={index} className="flex flex-wrap items-center gap-2 text-sm"><Checkbox checked={data.relationships.some(item => item.source_key === relationship.source_key && item.target_key === relationship.target_key)} onChange={(event) => { const updated = event.target.checked ? [...data.relationships, relationship] : data.relationships.filter(item => item.source_key !== relationship.source_key || item.target_key !== relationship.target_key); setData('relationships', updated); }} /><span className="font-medium">{relationship.source_key}</span><span>may reference</span><span className="font-medium">{relationship.target_key}</span><span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">{relationship.confidence} confidence</span></li>)}</ul>}
                    </div>

                    {/* Action Bar */}
                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-gray-200 pt-6">
                        <SecondaryButton as="a" href={route('imports.create')}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton onClick={handleCreate} disabled={processing || fields.length === 0}>
                            {processing ? 'Generating...' : 'Generate Workspace'}
                        </PrimaryButton>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
