import { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from '@inertiajs/react';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    as?: 'button' | 'a';
    href?: string;
    children: ReactNode;
}

export default function PrimaryButton({
    type = 'submit',
    className = '',
    disabled,
    as = 'button',
    href,
    children,
    ...props
}: PrimaryButtonProps) {
    if (as === 'a' && href) {
        return (
            <Link
                href={href}
                className={
                    `inline-flex items-center rounded-lg border border-transparent bg-[#1e4631] px-4 py-2 text-sm font-semibold text-white shadow-sm transition duration-150 ease-in-out hover:bg-[#163625] focus:bg-[#163625] focus:outline-none focus:ring-2 focus:ring-[#1e4631] focus:ring-offset-2 active:bg-[#122b1e] ${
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
                `inline-flex items-center rounded-lg border border-transparent bg-[#1e4631] px-4 py-2 text-sm font-semibold text-white shadow-sm transition duration-150 ease-in-out hover:bg-[#163625] focus:bg-[#163625] focus:outline-none focus:ring-2 focus:ring-[#1e4631] focus:ring-offset-2 active:bg-[#122b1e] ${
                    disabled && 'opacity-25'
                } ` + className
            }
            disabled={disabled}
        >
            {children}
        </button>
    );
}
