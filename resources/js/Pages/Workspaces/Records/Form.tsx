import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import { Head, Link, useForm } from '@inertiajs/react';

type Field = {
    key: string;
    label: string;
    data_type: string;
    is_required: boolean;
    is_auto_increment?: boolean;
    value?: string | null;
};

export default function RecordForm({
    workspace,
    fields,
    mode,
    record,
}: {
    workspace: { id: number; name: string };
    fields: Field[];
    mode: 'create' | 'edit';
    record?: Record<string, string | null> & { id: number };
}) {
    const initial = Object.fromEntries(
        fields.map((field) => [
            field.key,
            field.value ?? record?.[field.key] ?? '',
        ])
    );
    const { data, setData, post, put, processing, errors } =
        useForm<Record<string, string>>(initial);

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        mode === 'create'
            ? post(route('workspaces.records.store', workspace.id))
            : put(route('workspaces.records.update', [workspace.id, record?.id]));
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-sm font-semibold text-slate-800">
                    {workspace.name}
                </h2>
            }
        >
            <Head title={`${mode === 'create' ? 'Add' : 'Edit'} record`} />
            <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
                <Link
                    href={route('workspaces.records.index', workspace.id)}
                    className="text-sm font-medium text-[#1e4631] hover:underline"
                >
                    ← Back to records
                </Link>
                <div className="mb-5 mt-4">
                    <h1 className="text-2xl font-bold text-slate-900">
                        {mode === 'create' ? 'Add a record' : 'Edit record'}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Enter information for {workspace.name}.
                    </p>
                </div>
                <form
                    onSubmit={submit}
                    className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                    {fields.map((field) => {
                        const isAutoOnCreate =
                            mode === 'create' && Boolean(field.is_auto_increment);
                        return (
                            <div key={field.key}>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    {field.label}
                                    {field.is_required && !isAutoOnCreate
                                        ? ' *'
                                        : ''}
                                    <span className="ml-2 text-xs font-normal text-slate-400">
                                        {field.data_type}
                                    </span>
                                    {field.is_auto_increment && (
                                        <span className="ml-2 rounded bg-[#eef5f0] px-1.5 py-0.5 text-[10px] font-semibold text-[#1e4631]">
                                            Auto-Increment
                                        </span>
                                    )}
                                </label>
                                <input
                                    type={
                                        field.data_type === 'email'
                                            ? 'email'
                                            : field.data_type === 'date'
                                              ? 'date'
                                              : field.data_type === 'number' ||
                                                  field.data_type === 'currency'
                                                ? 'number'
                                                : 'text'
                                    }
                                    step={
                                        field.data_type === 'currency'
                                            ? 'any'
                                            : undefined
                                    }
                                    required={
                                        field.is_required && !isAutoOnCreate
                                    }
                                    placeholder={
                                        isAutoOnCreate
                                            ? 'Leave blank to auto-increment'
                                            : undefined
                                    }
                                    value={data[field.key] ?? ''}
                                    onChange={(event) =>
                                        setData(field.key, event.target.value)
                                    }
                                    className="w-full rounded-lg border-slate-300 focus:border-[#1e4631] focus:ring-[#1e4631]"
                                />
                                {errors[field.key] && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {errors[field.key]}
                                    </p>
                                )}
                            </div>
                        );
                    })}
                    <div className="flex gap-3 border-t border-slate-100 pt-5">
                        <PrimaryButton type="submit" disabled={processing}>
                            {processing ? 'Saving…' : 'Save record'}
                        </PrimaryButton>
                        <Link
                            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            href={route(
                                'workspaces.records.index',
                                workspace.id
                            )}
                        >
                            Cancel
                        </Link>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
