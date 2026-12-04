import { PageProps } from '@/types';
import { Head, Link } from '@inertiajs/react';

export default function Welcome({
    auth,
}: PageProps<Record<string, never>>) {
    return (
        <>
            <Head title="Welcome to LegacyLift" />
            <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
                {/* Navigation */}
                <nav className="border-b border-gray-200 bg-white">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="flex h-16 items-center justify-between">
                            <div className="flex items-center">
                                <h1 className="text-2xl font-bold text-gray-900">
                                    LegacyLift
                                </h1>
                            </div>
                            <div className="flex items-center gap-4">
                                {auth.user ? (
                                    <Link
                                        href={route('dashboard')}
                                        className="rounded-lg bg-[#1e4631] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#163625]"
                                    >
                                        Dashboard
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={route('login')}
                                            className="text-sm font-semibold text-gray-700 transition hover:text-gray-900"
                                        >
                                            Log in
                                        </Link>
                                        <Link
                                            href={route('register')}
                                            className="rounded-lg bg-[#1e4631] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#163625]"
                                        >
                                            Get Started
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </nav>

                {/* Hero Section */}
                <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <h2 className="text-5xl font-bold tracking-tight text-gray-900 sm:text-6xl">
                            Turn Spreadsheets Into
                            <span className="text-[#1e4631]"> Working Apps</span>
                        </h2>
                        <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600">
                            LegacyLift transforms your CSV and Excel files into
                            safe, metadata-driven business applications. No
                            coding required. No complex setup. Just upload,
                            review, and start managing your data.
                        </p>
                        <div className="mt-10 flex items-center justify-center gap-4">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="rounded-lg bg-[#1e4631] px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-[#163625] focus:outline-none focus:ring-2 focus:ring-[#1e4631] focus:ring-offset-2"
                                >
                                    Go to Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('register')}
                                        className="rounded-lg bg-[#1e4631] px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-[#163625] focus:outline-none focus:ring-2 focus:ring-[#1e4631] focus:ring-offset-2"
                                    >
                                        Get Started Free
                                    </Link>
                                    <Link
                                        href={route('login')}
                                        className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1e4631] focus:ring-offset-2"
                                    >
                                        Sign In
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* How It Works */}
                <div className="bg-white py-24">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="text-center">
                            <h3 className="text-3xl font-bold text-gray-900">
                                How It Works
                            </h3>
                            <p className="mt-4 text-lg text-gray-600">
                                Four simple steps to transform your data
                            </p>
                        </div>

                        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
                            {/* Step 1 */}
                            <div className="text-center">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                                    <svg
                                        className="h-8 w-8"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                                        />
                                    </svg>
                                </div>
                                <h4 className="mt-4 text-lg font-semibold text-gray-900">
                                    1. Upload
                                </h4>
                                <p className="mt-2 text-sm text-gray-600">
                                    Upload your CSV or Excel file. We support
                                    files up to 10 MB and 2,000 rows.
                                </p>
                            </div>

                            {/* Step 2 */}
                            <div className="text-center">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                                    <svg
                                        className="h-8 w-8"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                        />
                                    </svg>
                                </div>
                                <h4 className="mt-4 text-lg font-semibold text-gray-900">
                                    2. Review Data
                                </h4>
                                <p className="mt-2 text-sm text-gray-600">
                                    Preview your data and see quality insights.
                                    We'll detect any issues.
                                </p>
                            </div>

                            {/* Step 3 */}
                            <div className="text-center">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                                    <svg
                                        className="h-8 w-8"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                                        />
                                    </svg>
                                </div>
                                <h4 className="mt-4 text-lg font-semibold text-gray-900">
                                    3. Configure Fields
                                </h4>
                                <p className="mt-2 text-sm text-gray-600">
                                    Set field labels, data types, and
                                    validation. We suggest smart defaults.
                                </p>
                            </div>

                            {/* Step 4 */}
                            <div className="text-center">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                                    <svg
                                        className="h-8 w-8"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                                        />
                                    </svg>
                                </div>
                                <h4 className="mt-4 text-lg font-semibold text-gray-900">
                                    4. Generate App
                                </h4>
                                <p className="mt-2 text-sm text-gray-600">
                                    Get a working CRUD application instantly.
                                    Search, edit, and export your data.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Features */}
                <div className="py-24">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="text-center">
                            <h3 className="text-3xl font-bold text-gray-900">
                                Built for Safety and Simplicity
                            </h3>
                            <p className="mt-4 text-lg text-gray-600">
                                Enterprise-grade features without the complexity
                            </p>
                        </div>

                        <div className="mt-16 grid gap-8 md:grid-cols-3">
                            <div className="rounded-lg border border-gray-200 bg-white p-6">
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 text-green-600">
                                    <svg
                                        className="h-6 w-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                                        />
                                    </svg>
                                </div>
                                <h4 className="mt-4 text-lg font-semibold text-gray-900">
                                    Secure by Design
                                </h4>
                                <p className="mt-2 text-sm text-gray-600">
                                    Your data never executes as code. No
                                    formulas, no macros, no scripts. Just safe,
                                    validated data storage.
                                </p>
                            </div>

                            <div className="rounded-lg border border-gray-200 bg-white p-6">
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                                    <svg
                                        className="h-6 w-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M13 10V3L4 14h7v7l9-11h-7z"
                                        />
                                    </svg>
                                </div>
                                <h4 className="mt-4 text-lg font-semibold text-gray-900">
                                    Lightning Fast
                                </h4>
                                <p className="mt-2 text-sm text-gray-600">
                                    Generate workspaces in seconds. Search,
                                    filter, and paginate through thousands of
                                    records instantly.
                                </p>
                            </div>

                            <div className="rounded-lg border border-gray-200 bg-white p-6">
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
                                    <svg
                                        className="h-6 w-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                                        />
                                    </svg>
                                </div>
                                <h4 className="mt-4 text-lg font-semibold text-gray-900">
                                    Smart Type Detection
                                </h4>
                                <p className="mt-2 text-sm text-gray-600">
                                    Automatic detection of emails, dates,
                                    numbers, and more. Preserves leading zeroes
                                    in IDs and phone numbers.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* CTA */}
                <div className="bg-[#1e4631] py-16">
                    <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
                        <h3 className="text-3xl font-bold text-white">
                            Ready to transform your spreadsheets?
                        </h3>
                        <p className="mt-4 text-lg text-emerald-100">
                            Join others who have modernized their data
                            management with LegacyLift
                        </p>
                        <div className="mt-8">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="inline-flex items-center rounded-lg bg-white px-6 py-3 text-base font-semibold text-[#1e4631] shadow-sm transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#1e4631]"
                                >
                                    Go to Dashboard
                                </Link>
                            ) : (
                                <Link
                                    href={route('register')}
                                    className="inline-flex items-center rounded-lg bg-white px-6 py-3 text-base font-semibold text-[#1e4631] shadow-sm transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#1e4631]"
                                >
                                    Get Started Free
                                </Link>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <footer className="border-t border-gray-200 bg-white py-8">
                    <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
                        <p className="text-sm text-gray-500">
                            &copy; {new Date().getFullYear()} LegacyLift. Built
                            for Kiroween 2026 Hackathon.
                        </p>
                        <p className="mt-2 text-xs text-gray-400">
                            Demo version - Do not upload sensitive or
                            confidential data
                        </p>
                    </div>
                </footer>
            </div>
        </>
    );
}
