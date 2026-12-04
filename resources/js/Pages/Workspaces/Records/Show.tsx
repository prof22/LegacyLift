import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import { Head, Link, router } from '@inertiajs/react';

type Field = { key: string; label: string; data_type: string; is_required: boolean };
type RecordDetail = { id: number; data: Record<string, string | null>; created_at: string | null; updated_at: string | null };

export default function RecordShow({ workspace, record, fields }: { workspace: { id: number; name: string }; record: RecordDetail; fields: Field[] }) {
    const remove = () => {
        if (window.confirm('Delete this record? This cannot be undone.')) {
            router.delete(route('workspaces.records.destroy', [workspace.id, record.id]));
        }
    };

    return <AuthenticatedLayout header={<span className="text-sm text-stone-500">{workspace.name} / Record #{record.id}</span>}>
        <Head title={`Record ${record.id} · ${workspace.name}`} />
        <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
            <Link href={route('workspaces.records.index', workspace.id)} className="text-sm font-medium text-[#1e4631] hover:underline">← Back to records</Link>
            <section className="flex flex-wrap items-end justify-between gap-4">
                <div><p className="text-sm font-medium text-[#66816f]">{workspace.name}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-900">Record details</h1><p className="mt-2 text-sm text-stone-500">Review every field and its detected type.</p></div>
                <div className="flex gap-2"><button onClick={remove} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50">Delete</button><PrimaryButton as="a" href={route('workspaces.records.edit', [workspace.id, record.id])}>Edit record</PrimaryButton></div>
            </section>
            <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                <div className="flex flex-wrap gap-x-8 gap-y-2 border-b border-stone-100 bg-[#faf9f6] px-6 py-4 text-sm text-stone-500"><span>Record <strong className="text-stone-800">#{record.id}</strong></span><span>Created <strong className="text-stone-800">{record.created_at ?? '—'}</strong></span><span>Last updated <strong className="text-stone-800">{record.updated_at ?? '—'}</strong></span></div>
                <dl className="grid divide-y divide-stone-100 px-6 sm:grid-cols-2 sm:divide-y-0 sm:gap-x-10">{fields.map(field => <div key={field.key} className="border-b border-stone-100 py-5"><dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-stone-500"><span>{field.label}</span><span className="rounded-full bg-[#f1f4ef] px-2 py-0.5 normal-case tracking-normal text-[#54705d]">{field.data_type}</span>{field.is_required && <span className="text-rose-500">Required</span>}</dt><dd className="mt-2 break-words text-sm text-stone-900">{record.data[field.key] || <span className="text-stone-300">No value</span>}</dd></div>)}</dl>
            </section>
        </main>
    </AuthenticatedLayout>;
}
