import { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from '@inertiajs/react';

interface SecondaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    as?: 'button' | 'a';
    href?: string;
    children: ReactNode;
}

export default function SecondaryButton({
    type = 'button',
    className = '',
    disabled,
    as = 'button',
    href,
    children,
    ...props
}: SecondaryButtonProps) {
    if (as === 'a' && href) {
        return (
            <Link
                href={href}
                className={
                    `inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-widest text-gray-700 shadow-sm transition duration-150 ease-in-out hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-25 ${
                        disabled && 'opacity-25'
                    } ` + className
                }
                disabled={disabled}
            >
                {children}
            </Link>
        );
    }

    return (
        <button
            {...props}
            type={type}
            className={
                `inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-widest text-gray-700 shadow-sm transition duration-150 ease-in-out hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-25 ${
                    disabled && 'opacity-25'
                } ` + className
            }
            disabled={disabled}
        >
            {children}
        </button>
    );
}
