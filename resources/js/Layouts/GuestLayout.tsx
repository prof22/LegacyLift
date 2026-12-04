import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';

export default function Guest({ children }: PropsWithChildren) {
    return (
        <div className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(440px,0.86fr)]">
            <aside className="relative hidden overflow-hidden bg-slate-950 px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
                <div className="absolute -right-40 -top-36 h-[34rem] w-[34rem] rounded-full border border-white/10" />
                <div className="absolute -right-16 -top-12 h-[26rem] w-[26rem] rounded-full border border-white/10" />
                <div className="absolute -bottom-48 -left-28 h-[34rem] w-[34rem] rounded-full bg-[#1e4631]/30 blur-3xl" />
                <Link href="/" className="relative z-10 inline-flex items-center gap-3 self-start">
                    <ApplicationLogo className="h-11 w-11 text-emerald-400" />
                    <span className="text-xl font-semibold tracking-tight">LegacyLift</span>
                </Link>
                <div className="relative z-10 max-w-xl pb-12">
                    <span className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-emerald-200">From spreadsheet to software</span>
                    <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Make your business data work harder.</h1>
                    <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">Turn the spreadsheets you already use into a clear, searchable workspace for managing your day-to-day operations.</p>
                    <div className="mt-9 grid gap-4 sm:grid-cols-3">
                        {[['01', 'Upload', 'CSV or Excel'], ['02', 'Review', 'Fields and data'], ['03', 'Manage', 'A working app']].map(([number, title, detail]) => <div key={number} className="border-t border-white/15 pt-3"><span className="text-xs font-semibold text-emerald-300">{number}</span><p className="mt-2 text-sm font-semibold">{title}</p><p className="mt-1 text-xs text-slate-400">{detail}</p></div>)}
                    </div>
                </div>
                <p className="relative z-10 text-xs text-slate-400">A simpler way to move beyond spreadsheets.</p>
            </aside>

            <main className="flex min-h-screen flex-col bg-slate-50 lg:bg-white">
                <div className="flex h-20 items-center justify-between px-6 sm:px-10 lg:justify-end lg:px-12">
                    <Link href="/" className="inline-flex items-center gap-2 lg:hidden"><ApplicationLogo className="h-9 w-9 text-[#1e4631]" /><span className="font-semibold text-slate-900">LegacyLift</span></Link>
                    <Link href="/" className="text-sm font-medium text-slate-500 transition hover:text-slate-900">Back to home</Link>
                </div>
                <div className="flex flex-1 items-center justify-center px-5 pb-12 sm:px-10 lg:px-12">
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">{children}</div>
                </div>
                <footer className="px-6 pb-6 text-center text-xs text-slate-400">© {new Date().getFullYear()} LegacyLift</footer>
            </main>
        </div>
    );
}
