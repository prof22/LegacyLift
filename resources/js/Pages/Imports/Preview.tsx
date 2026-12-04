import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatCard from '@/Components/StatCard';
import { Head, usePage } from '@inertiajs/react';

type ImportData = { id: number; original_filename: string; headers: string[]; original_headers: string[]; rows: Record<string, string>[]; total_rows: number; warnings: Record<string, { message?: string }>; status: string };
export default function ImportPreview() {
    const { import: data, flash } = usePage().props as unknown as { import: ImportData; flash?: { success?: string; error?: string } };
    const headers = data.headers ?? Object.keys(data.rows[0] ?? {});
    const warningCount = Object.keys(data.warnings ?? {}).length;
    return <AuthenticatedLayout header={<h2 className="text-xl font-semibold text-gray-800">Preview import</h2>}>
        <Head title="Preview import" />
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
            {flash?.success && <p className="rounded-md border border-green-200 bg-green-50 p-4 text-green-800">{flash.success}</p>}{flash?.error && <p className="rounded-md border border-red-200 bg-red-50 p-4 text-red-800">{flash.error}</p>}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-white p-6"><div><h3 className="font-semibold text-gray-900">{data.original_filename}</h3><p className="mt-1 text-sm text-gray-500">{data.total_rows} data rows · {headers.length} columns · {data.status}</p></div><div className="flex gap-2"><SecondaryButton as="a" href={route('imports.create')}>Choose another file</SecondaryButton><PrimaryButton as="a" href={route('imports.schema', data.id)}>Review schema</PrimaryButton></div></section>
            <div className="grid gap-4 sm:grid-cols-3"><StatCard title="Total rows" value={data.total_rows} description="Rows to import"/><StatCard title="Columns" value={headers.length} description="Detected from header row"/><StatCard title="Quality warnings" value={warningCount} description={warningCount ? 'Review before generating' : 'Analysis found no warnings'} variant={warningCount ? 'default' : 'success'}/></div>
            {warningCount > 0 && <section className="rounded-lg border border-amber-200 bg-amber-50 p-5"><h3 className="font-semibold text-amber-900">Data quality warnings</h3><ul className="mt-2 list-disc pl-5 text-sm text-amber-800">{Object.values(data.warnings).map((warning, i) => <li key={i}>{warning.message}</li>)}</ul></section>}
            <section className="overflow-hidden rounded-lg border bg-white"><h3 className="border-b bg-gray-50 px-5 py-4 font-medium">First 20 data rows</h3><div className="overflow-x-auto"><table className="min-w-full divide-y"><thead className="bg-gray-50"><tr>{headers.map((key, i) => <th key={key} className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">{data.original_headers[i] || key}</th>)}</tr></thead><tbody className="divide-y">{data.rows.map((row, i) => <tr key={i}>{headers.map(key => <td key={key} className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">{row[key] || <span className="italic text-gray-400">(empty)</span>}</td>)}</tr>)}{data.rows.length === 0 && <tr><td colSpan={headers.length} className="p-6 text-center text-gray-500">No data rows found.</td></tr>}</tbody></table></div></section>
        </div>
    </AuthenticatedLayout>;
}
