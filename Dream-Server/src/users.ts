import { pool } from "./db";

export interface DbUser {
    id: string;
    email: string;
    password_hash: string;
    full_name: string | null;
    last_sign_in_at: Date | null;
    created_at: Date;
}

export interface PublicUser {
    id: string;
    email: string;
    user_metadata: {
        full_name: string | null;
    };
    last_sign_in_at: string | null;
}

export function toPublicUser(row: DbUser): PublicUser {
    return {
        id: row.id,
        email: row.email,
        user_metadata: {
            full_name: row.full_name,
        },
        last_sign_in_at: row.last_sign_in_at ? row.last_sign_in_at.toISOString() : null,
    };
}

export async function findUserByEmail(email: string): Promise<DbUser | null> {
    const { rows } = await pool.query<DbUser>("SELECT * FROM users WHERE email = $1", [
        email.toLowerCase(),
    ]);
    return rows[0] ?? null;
}

export async function findUserById(id: string): Promise<DbUser | null> {
    const { rows } = await pool.query<DbUser>("SELECT * FROM users WHERE id = $1", [id]);
    return rows[0] ?? null;
}

export async function createUser(
    email: string,
    passwordHash: string,
    fullName: string | null,
): Promise<DbUser> {
    const { rows } = await pool.query<DbUser>(
        `INSERT INTO users (email, password_hash, full_name, last_sign_in_at)
         VALUES ($1, $2, $3, NOW())
         RETURNING *`,
        [email.toLowerCase(), passwordHash, fullName],
    );
    return rows[0];
}

export async function touchLastSignIn(userId: string): Promise<void> {
    await pool.query("UPDATE users SET last_sign_in_at = NOW() WHERE id = $1", [userId]);
}

export async function updateUserFullName(userId: string, fullName: string): Promise<DbUser | null> {
    const { rows } = await pool.query<DbUser>(
        "UPDATE users SET full_name = $2 WHERE id = $1 RETURNING *",
        [userId, fullName],
    );
    return rows[0] ?? null;
}