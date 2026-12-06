export interface AuthUser {
    id: string;
    email: string;
    user_metadata: {
        full_name: string | null;
    };
    last_sign_in_at: string | null;
}

export interface AuthSession {
    access_token: string;
    user: AuthUser;
}