import { SVGAttributes } from 'react';

export default function ApplicationLogo(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="LegacyLift">
            <rect width="48" height="48" rx="13" fill="currentColor" />
            <path d="M14 12.5h12.5a7.5 7.5 0 0 1 0 15H20v8h-6V12.5Z" stroke="white" strokeWidth="3" strokeLinejoin="round" />
            <path d="M20 21.5h6.5a1.5 1.5 0 0 1 0 3H20v-3Z" fill="white" />
            <path d="M30 35.5h5" stroke="white" strokeWidth="3" strokeLinecap="round" />
        </svg>
    );
}
