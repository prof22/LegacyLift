import ApplicationLogo from '@/Components/ApplicationLogo';
import Dropdown from '@/Components/Dropdown';
import Sidebar from '@/Components/Sidebar';
import Toast from '@/Components/Toast';
import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren, ReactNode } from 'react';

export default function Authenticated({
    header,
    children,
}: PropsWithChildren<{ header?: ReactNode }>) {
    const { auth } = usePage().props;
    const currentPath = window.location.pathname;

    return (
        <div className="min-h-screen bg-slate-50">
            <Toast />
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white print:hidden lg:flex">
                <Sidebar currentPath={currentPath} />
            </aside>

            {/* Mobile Header */}
            <div className="print:hidden lg:hidden">
                <nav className="border-b border-gray-200 bg-white">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="flex h-16 justify-between">
                            <div className="flex items-center">
                                <Link href="/" className="inline-flex items-center gap-2"><ApplicationLogo className="h-9 w-9 text-[#1e4631]" /><span className="font-semibold text-slate-900">LegacyLift</span></Link>
                            </div>
                            <div className="flex items-center">
                                <div className="relative">
                                    <Dropdown>
                                        <Dropdown.Trigger>
                                            <span className="inline-flex rounded-md">
                                                <button
                                                    type="button"
                                                    className="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium leading-4 text-gray-700 transition duration-150 ease-in-out hover:bg-gray-50 focus:outline-none"
                                                >
                                                    {auth.user.name}
                                                    <svg
                                                        className="-me-0.5 ms-2 h-4 w-4"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        viewBox="0 0 20 20"
                                                        fill="currentColor"
                                                    >
                                                        <path
                                                            fillRule="evenodd"
                                                            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                                                            clipRule="evenodd"
                                                        />
                                                    </svg>
                                                </button>
                                            </span>
                                        </Dropdown.Trigger>
                                        <Dropdown.Content>
                                            <Dropdown.Link href={route('profile.edit')}>
                                                Profile
                                            </Dropdown.Link>
                                            <Dropdown.Link
                                                href={route('logout')}
                                                method="post"
                                                as="button"
                                            >
                                                Log Out
                                            </Dropdown.Link>
                                        </Dropdown.Content>
                                    </Dropdown>
                                </div>
                            </div>
                        </div>
                    </div>
                </nav>
            </div>

            <div className="min-h-screen lg:pl-64 print:pl-0">
                <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
                    <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
                        <div className="flex min-w-0 items-center gap-3"><div className="text-sm font-medium text-slate-500">LegacyLift</div>{header && <div className="hidden h-5 border-l border-slate-200 sm:block" />}{header && <div className="min-w-0 truncate">{header}</div>}</div>
                        <div className="flex items-center gap-3"><Link href={route('profile.edit')} className="hidden text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline">{auth.user.name}</Link><Link href={route('profile.edit')} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eef5f0] text-sm font-semibold text-[#1e4631]">{auth.user.name.charAt(0).toUpperCase()}</Link><Link href={route('logout')} method="post" as="button" className="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700">Sign out</Link></div>
                    </div>
                </header>

                <main>{children}</main>
            </div>
        </div>
    );
}
