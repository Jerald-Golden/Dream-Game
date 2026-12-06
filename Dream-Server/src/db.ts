import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error("Missing DATABASE_URL environment variable");
}

function useSsl(url: string): boolean {
    if (process.env.DATABASE_SSL === "true") return true;
    if (process.env.DATABASE_SSL === "false") return false;
    // Neon and most managed Postgres URLs require TLS
    return url.includes("neon.tech") || /sslmode=(require|verify-full|prefer)/i.test(url);
}

export const pool = new Pool({
    connectionString,
    ssl: useSsl(connectionString) ? { rejectUnauthorized: false } : undefined,
});

export async function initDb(): Promise<void> {
    await pool.query("CREATE EXTENSION IF NOT EXISTS pgcrypto");
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name TEXT,
            last_sign_in_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
}