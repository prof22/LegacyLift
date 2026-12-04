import { ReactNode } from 'react';
import { Link } from '@inertiajs/react';

interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description: string;
    actionLabel?: string;
    actionHref?: string;
    onAction?: () => void;
}

export default function EmptyState({
    icon,
    title,
    description,
    actionLabel,
    actionHref,
    onAction,
}: EmptyStateProps) {
    return (
        <div className="rounded-lg border-2 border-dashed border-gray-300 bg-white px-6 py-12 text-center">
            {icon && (
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                    {icon}
                </div>
            )}
            <h3 className="mt-4 text-lg font-semibold text-gray-900">
                {title}
            </h3>
            <p className="mt-2 text-sm text-gray-500">{description}</p>
            {(actionLabel && (actionHref || onAction)) && (
                <div className="mt-6">
                    {actionHref ? (
                        <Link
                            href={actionHref}
                            className="inline-flex items-center rounded-lg bg-[#1e4631] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#163625] focus:outline-none focus:ring-2 focus:ring-[#1e4631] focus:ring-offset-2"
                        >
                            {actionLabel}
                        </Link>
                    ) : (
                        <button
                            type="button"
                            onClick={onAction}
                            className="inline-flex items-center rounded-lg bg-[#1e4631] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#163625] focus:outline-none focus:ring-2 focus:ring-[#1e4631] focus:ring-offset-2"
                        >
                            {actionLabel}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
