import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false as boolean,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Log in" />

            <div className="mb-7"><p className="text-sm font-semibold text-[#1e4631]">Welcome back</p><h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Sign in to your account</h1><p className="mt-2 text-sm leading-6 text-slate-500">Continue managing your workspaces and business records.</p></div>

            {status && (
                <div className="mb-4 text-sm font-medium text-green-600">
                    {status}
                </div>
            )}

            <form onSubmit={submit}>
                <div>
                    <InputLabel htmlFor="email" value="Email" />

                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="mt-1 block w-full"
                        autoComplete="username"
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                    />

                    <InputError message={errors.email} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="password" value="Password" />

                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="mt-1 block w-full"
                        autoComplete="current-password"
                        onChange={(e) => setData('password', e.target.value)}
                    />

                    <InputError message={errors.password} className="mt-2" />
                </div>

                <div className="mt-4 flex items-center">
                    <label className="flex items-center">
                        <Checkbox
                            name="remember"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                        />
                        <span className="ms-2 text-sm text-gray-600">Remember me</span>
                    </label>
                </div>

                <div className="mt-6 flex flex-col-reverse items-stretch gap-4">
                    {canResetPassword && (
                        <Link
                            href={route('password.request')}
                            className="text-center text-sm font-medium text-[#1e4631] hover:text-[#163625] sm:text-left"
                        >
                            Forgot your password?
                        </Link>
                    )}

                    <PrimaryButton type="submit" className="w-full justify-center py-3 text-sm" disabled={processing}>
                        {processing ? 'Signing in…' : 'Sign in'}
                    </PrimaryButton>
                </div>
            </form>
            <p className="mt-7 border-t border-slate-100 pt-6 text-center text-sm text-slate-500">New to LegacyLift? <Link href={route('register')} className="font-semibold text-[#1e4631] hover:text-[#163625]">Create an account</Link></p>
        </GuestLayout>
    );
}
