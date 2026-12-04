import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link, usePage } from '@inertiajs/react';

interface SidebarProps {
    currentPath: string;
}

export default function Sidebar({ currentPath }: SidebarProps) {
    const { auth } = usePage().props;
    const workspaceId = currentPath.match(/^\/workspaces\/(\d+)(?:\/|$)/)?.[1];
    const isArchived =
        currentPath === '/workspaces' &&
        typeof window !== 'undefined' &&
        window.location.search.includes('archived=1');

    const items = [
        {
            name: 'Dashboard',
            href: route('dashboard'),
            icon: 'M3 10.5 12 3l9 7.5M5.5 9v11h13V9M9 20v-6h6v6',
            active: currentPath === '/dashboard',
        },
        {
            name: 'Workspaces',
            href: route('workspaces.index'),
            icon: 'M3 7.5A1.5 1.5 0 0 1 4.5 6H10l2 2h7.5A1.5 1.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z',
            active: currentPath.startsWith('/workspaces') && !isArchived,
        },
        {
            name: 'Import Spreadsheet',
            href: route('imports.create'),
            icon: 'M12 16V4m0 0L7 9m5-5 5 5M4 16v4h16v-4',
            active: currentPath.startsWith('/imports'),
        },
        {
            name: 'Archived',
            href: route('workspaces.index', { archived: 1 }),
            icon: 'M4 7h16M5 7l1 13h12l1-13M9 11v5m6-5v5M3 4h18v3H3z',
            active: isArchived,
        },
    ];

    const icon = (path: string, className = 'h-[18px] w-[18px]') => (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={path} />
        </svg>
    );

    return (
        <div className="flex h-full w-full flex-col bg-white text-slate-700">
            <div className="flex h-16 shrink-0 items-center border-b border-slate-200 px-5">
                <Link href={route('dashboard')} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1e4631] shadow-sm">
                        <ApplicationLogo className="h-5 w-5 text-white" />
                    </span>
                    <div>
                        <span className="block text-base font-bold tracking-tight text-slate-900">
                            LegacyLift
                        </span>
                        <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
                            Data Workspace
                        </span>
                    </div>
                </Link>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-5">
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Platform
                </p>
                <nav className="space-y-1">
                    {items.map((item) => (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                item.active
                                    ? 'bg-[#eef5f0] text-[#1e4631]'
                                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                        >
                            {icon(
                                item.icon,
                                `h-[18px] w-[18px] ${
                                    item.active
                                        ? 'text-[#1e4631]'
                                        : 'text-slate-400 group-hover:text-slate-600'
                                }`
                            )}
                            <span>{item.name}</span>
                            {item.name === 'Import Spreadsheet' && (
                                <span className="ml-auto rounded bg-[#1e4631] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                                    New
                                </span>
                            )}
                        </Link>
                    ))}
                </nav>

                {workspaceId && (
                    <div className="mt-7 border-t border-slate-100 pt-5">
                        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Active Workspace
                        </p>
                        <div className="mb-2 flex items-center gap-2 px-3 text-xs font-semibold text-slate-700">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            Workspace #{workspaceId}
                        </div>
                        <nav className="space-y-1">
                            <Link
                                href={route('workspaces.show', workspaceId)}
                                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    currentPath === `/workspaces/${workspaceId}`
                                        ? 'bg-[#eef5f0] text-[#1e4631]'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                            >
                                {icon('M3 10.5 12 3l9 7.5M5.5 9v11h13V9')}
                                Overview & Schema
                            </Link>
                            <Link
                                href={route('workspaces.records.index', workspaceId)}
                                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    currentPath.includes('/records')
                                        ? 'bg-[#eef5f0] text-[#1e4631]'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                            >
                                {icon('M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01')}
                                Data & Views
                            </Link>
                            <Link
                                href={route('workspaces.report', workspaceId)}
                                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    currentPath.includes('/report')
                                        ? 'bg-[#eef5f0] text-[#1e4631]'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                            >
                                {icon('M9 17v-6m3 6V7m3 10v-4M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z')}
                                Executive Report
                            </Link>
                            <a
                                href={route('workspaces.export', workspaceId)}
                                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                            >
                                {icon('M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3')}
                                Export CSV
                            </a>
                        </nav>
                    </div>
                )}

                <div className="mt-7 border-t border-slate-100 pt-5">
                    <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Account
                    </p>
                    <Link
                        href={route('profile.edit')}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                            currentPath.startsWith('/profile')
                                ? 'bg-[#eef5f0] text-[#1e4631]'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                    >
                        {icon('M12 8v8m-4-4h8M4 5h16v14H4z')}
                        <span>Profile & Settings</span>
                    </Link>
                </div>
            </div>

            <div className="border-t border-slate-200 p-4">
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1e4631] text-sm font-semibold text-white">
                        {auth.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900">
                            {auth.user.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                            {auth.user.email}
                        </p>
                    </div>
                    <Link
                        title="Sign out"
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700"
                    >
                        {icon('M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6')}
                    </Link>
                </div>
            </div>
        </div>
    );
}
