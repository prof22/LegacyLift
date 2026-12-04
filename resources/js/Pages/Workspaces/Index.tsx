import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import EmptyState from '@/Components/EmptyState';
import StatCard from '@/Components/StatCard';
import { Head, Link, router, usePage } from '@inertiajs/react';

export default function WorkspacesIndex() {
    const props = usePage().props as unknown as {
        workspaces: {
            data: Array<{
                id: number;
                name: string;
                description: string | null;
                record_count: number;
                field_count: number;
                created_at: string;
                archived: boolean;
            }>;
            links: Array<{ url: string | null; label: string; active: boolean }>;
            current_page: number;
            last_page: number;
            per_page: number;
            total: number;
        };
        totals: { records: number; fields: number };
        flash?: { success?: string; error?: string };
        archived: boolean;
    };

    const { workspaces, totals, flash, archived } = props;

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <div><h2 className="text-xl font-semibold leading-tight text-gray-800">{archived ? 'Archived workspaces' : 'Workspaces'}</h2><Link href={route('workspaces.index', { archived: archived ? undefined : 1 })} className="mt-1 inline-block text-sm text-gray-500 hover:text-gray-800">{archived ? '← Active workspaces' : 'View archive'}</Link></div>
                    <PrimaryButton as="a" href={route('imports.create')}>
                        + New Import
                    </PrimaryButton>
                </div>
            }
        >
            <Head title="Workspaces" />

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

                    {/* Stats */}
                    <div className="mb-8 grid gap-6 sm:grid-cols-3">
                        <StatCard
                            title="Total Workspaces"
                            value={workspaces.total}
                            variant="primary"
                            description="Your created workspaces"
                        />
                        <StatCard
                            title="Total Records"
                            value={totals.records}
                            description="All records across workspaces"
                        />
                        <StatCard
                            title="Total Fields"
                            value={totals.fields}
                            description="Total columns across workspaces"
                        />
                    </div>

                    {workspaces.data.length === 0 ? (
                        <EmptyState
                            title="No workspaces yet"
                            description="Import a spreadsheet to get started. Your data will be transformed into a fully functional application."
                            actionLabel="Import Spreadsheet"
                            actionHref={route('imports.create')}
                        />
                    ) : (
                        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Name
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Records
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Fields
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Created
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 bg-white">
                                    {workspaces.data.map((workspace) => (
                                        <tr key={workspace.id}>
                                            <td className="whitespace-nowrap px-6 py-4">
                                                <Link
                                                    href={route('workspaces.show', workspace.id)}
                                                    className="font-medium text-[#1e4631] hover:text-[#163625]"
                                                >
                                                    {workspace.name}
                                                </Link>
                                                {workspace.description && (
                                                    <div className="text-sm text-gray-500">
                                                        {workspace.description}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                                                {workspace.record_count}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                                                {workspace.field_count}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                                                {new Date(workspace.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                                                <Link
                                                    href={route('workspaces.show', workspace.id)}
                                                    className="mr-3 text-[#1e4631] hover:underline"
                                                >
                                                    View
                                                </Link>
                                                <Link
                                                    href={route('workspaces.export', workspace.id)}
                                                    className="mr-3 text-[#1e4631] hover:underline"
                                                >
                                                    Export
                                                </Link>
                                                <button onClick={() => router.post(route('workspaces.duplicate', workspace.id))} className="mr-3 text-sm text-[#1e4631] hover:underline">Duplicate</button>
                                                <button onClick={() => router.patch(route('workspaces.archive', workspace.id))} className="text-sm text-[#b65d43] hover:underline">{archived ? 'Restore' : 'Archive'}</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {/* Pagination */}
                            {workspaces.links.length > 3 && (
                                <div className="border-t border-gray-200 bg-white px-4 py-3 flex items-center justify-between sm:px-6">
                                    <div className="text-sm text-gray-700">
                                    Page {workspaces.current_page} of{' '}
                                    {workspaces.last_page}
                                    </div>
                                    <div className="flex space-x-2">
                                        {workspaces.links.map((link, index) => (
                                            link.url ? (
                                                <Link
                                                    key={index}
                                                    href={link.url}
                                                    className={`rounded-md px-3 py-2 text-sm font-medium ${
                                                        link.active
                                                            ? 'bg-[#eef5f0] text-[#1e4631]'
                                                            : 'text-gray-500 hover:bg-gray-50'
                                                    }`}
                                                >
                                                    {link.label}
                                                </Link>
                                            ) : (
                                                <span
                                                    key={index}
                                                    className="rounded-md px-3 py-2 text-sm font-medium text-gray-500"
                                                >
                                                    ...
                                                </span>
                                            )
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
