export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at?: string;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
    };
    errors?: Record<string, string>;
    flash?: {
        success?: string;
        error?: string;
        warning?: string;
        info?: string;
    };
};

// Import page props
export interface ImportPageProps extends PageProps {
    import: {
        id: number;
        original_filename: string;
        rows: Record<string, string>[];
        total_rows: number;
    };
}
