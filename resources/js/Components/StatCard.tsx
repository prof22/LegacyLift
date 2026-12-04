import { ReactNode } from 'react';

interface StatCardProps {
    title: string;
    value: string | number;
    icon?: ReactNode;
    description?: string;
    variant?: 'default' | 'primary' | 'success' | 'warning';
}

export default function StatCard({
    title,
    value,
    icon,
    description,
    variant = 'default',
}: StatCardProps) {
    const variantClasses = {
        default: 'bg-white border-slate-200',
        primary: 'bg-[#eef5f0] border-emerald-200',
        success: 'bg-emerald-50 border-emerald-200',
        warning: 'bg-amber-50 border-amber-200',
    };

    const iconClasses = {
        default: 'text-slate-600',
        primary: 'text-[#1e4631]',
        success: 'text-emerald-700',
        warning: 'text-amber-600',
    };

    return (
        <div
            className={`rounded-lg border p-6 ${variantClasses[variant]} transition-shadow hover:shadow-md`}
        >
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <p className="text-sm font-medium text-gray-600">
                        {title}
                    </p>
                    <p className="mt-2 text-3xl font-semibold text-gray-900">
                        {value}
                    </p>
                    {description && (
                        <p className="mt-2 text-sm text-gray-500">
                            {description}
                        </p>
                    )}
                </div>
                {icon && (
                    <div
                        className={`flex h-12 w-12 items-center justify-center rounded-lg ${iconClasses[variant]}`}
                    >
                        {icon}
                    </div>
                )}
            </div>
        </div>
    );
}
