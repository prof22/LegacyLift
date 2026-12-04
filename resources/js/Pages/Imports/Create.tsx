import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import { Head, Form, router, usePage } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';

interface SampleTemplate {
    id: string;
    name: string;
    category: string;
    type?: string;
    description: string;
    rows: number;
    fields: number;
}

export default function ImportCreate({
    sampleTemplates = [],
}: {
    sampleTemplates?: SampleTemplate[];
}) {
    const { errors, flash } = usePage().props as {
        errors?: Record<string, string>;
        flash?: { success?: string; error?: string };
    };
    const [selectedSector, setSelectedSector] = useState<string>('All');
    const sectors = ['All', 'School', 'Small Business', 'Cooperative', 'Healthcare', 'Hospitality', 'Real Estate'];
    const filteredTemplates =
        selectedSector === 'All'
            ? sampleTemplates
            : sampleTemplates.filter((t) => t.category === selectedSector);

    const handleSubmit: FormEventHandler<HTMLFormElement> = () => {
        // Form will be submitted via Inertia
    };

    const launchSample = (templateId: string) => {
        router.post(route('imports.sample', templateId));
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-sm font-semibold text-slate-800">
                    Import Spreadsheet
                </h2>
            }
        >
            <Head title="Upload Spreadsheet" />

            <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
                {flash?.success && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                        {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                        {flash.error}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                        <h1 className="text-xl font-bold text-slate-900">
                            Upload Excel or CSV File
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            LegacyLift analyses headers, infers data types,
                            flags quality issues, and builds your workspace.
                        </p>

                        <Form
                            method="POST"
                            action={route('imports.store')}
                            className="mt-6 space-y-6"
                            encType="multipart/form-data"
                            onSubmit={handleSubmit}
                        >
                            <div>
                                <label
                                    htmlFor="file"
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    Select Spreadsheet (.csv or .xlsx)
                                </label>
                                <input
                                    id="file"
                                    name="file"
                                    type="file"
                                    accept=".csv,.xlsx"
                                    className="mt-2 block w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-900 file:mr-4 file:rounded-lg file:border-0 file:bg-[#1e4631] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-[#163625]"
                                />
                                {errors?.file && (
                                    <p className="mt-2 text-sm text-red-600">
                                        {errors.file}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                                <SecondaryButton
                                    as="a"
                                    href={route('workspaces.index')}
                                >
                                    Cancel
                                </SecondaryButton>
                                <PrimaryButton
                                    type="submit"
                                    className="bg-[#1e4631] hover:bg-[#163625]"
                                >
                                    Upload &amp; Analyse →
                                </PrimaryButton>
                            </div>
                        </Form>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
                            File Guidelines
                        </h3>
                        <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                            <li>• Supported formats: CSV (.csv) or Excel (.xlsx)</li>
                            <li>• Maximum file size: 10 MB</li>
                            <li>• Maximum rows: 2,000 per import</li>
                            <li>• First row should contain column headers</li>
                            <li>
                                • <strong>Privacy:</strong> Do not upload
                                sensitive or confidential data
                            </li>
                        </ul>
                    </div>
                </div>

                {sampleTemplates.length > 0 && (
                    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Or Choose a Sector &amp; Template
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Pick your industry and record type (e.g. School Results vs. Tuition Fee) to launch immediately.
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
                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredTemplates.map((tpl) => (
                                <div
                                    key={tpl.id}
                                    className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-4 transition hover:border-[#1e4631]/40"
                                >
                                    <div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="inline-block rounded bg-[#eef5f0] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1e4631]">
                                                {tpl.category}
                                            </span>
                                            {tpl.type && (
                                                <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                                                    {tpl.type}
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="mt-2 text-sm font-semibold text-slate-900">
                                            {tpl.name}
                                        </h3>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {tpl.description}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => launchSample(tpl.id)}
                                        className="mt-4 w-full rounded-lg border border-[#1e4631] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e4631] transition hover:bg-[#1e4631] hover:text-white"
                                    >
                                        Launch ({tpl.rows} rows)
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
