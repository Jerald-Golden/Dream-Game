import express from "express";
import bcrypt from "bcryptjs";
import {
    createUser,
    findUserByEmail,
    findUserById,
    toPublicUser,
    touchLastSignIn,
    updateUserFullName,
} from "./users";
import { signAccessToken, verifyAccessToken } from "./jwt";

const router = express.Router();

function sessionResponse(user: ReturnType<typeof toPublicUser>, accessToken: string) {
    return {
        session: {
            access_token: accessToken,
            user,
        },
    };
}

router.post("/login", async (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await findUserByEmail(email);
    if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
        return res.status(401).json({ error: "Invalid email or password" });
    }

    await touchLastSignIn(user.id);
    const refreshed = (await findUserById(user.id)) ?? user;
    const publicUser = toPublicUser(refreshed);
    const token = signAccessToken({ sub: refreshed.id, email: refreshed.email });

    return res.json(sessionResponse(publicUser, token));
});

router.post("/signup", async (req, res) => {
    const { email, password, name } = req.body as {
        email?: string;
        password?: string;
        name?: string;
    };
    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
    }
    if (password.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
        return res.status(400).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await createUser(email, passwordHash, name?.trim() || null);
    const publicUser = toPublicUser(user);
    const token = signAccessToken({ sub: user.id, email: user.email });

    return res.json(sessionResponse(publicUser, token));
});

router.post("/logout", async (_req, res) => {
    return res.json({ message: "Logged out" });
});

router.get("/me", async (req, res) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
        return res.status(401).json({ error: "No token provided" });
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
        return res.status(401).json({ error: "Invalid token" });
    }

    const user = await findUserById(payload.sub);
    if (!user) {
        return res.status(401).json({ error: "Invalid token" });
    }

    return res.json({ user: toPublicUser(user) });
});

router.patch("/profile", async (req, res) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
        return res.status(401).json({ error: "No token provided" });
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
        return res.status(401).json({ error: "Invalid token" });
    }

    const { full_name } = req.body as { full_name?: string };
    if (!full_name?.trim()) {
        return res.status(400).json({ error: "Display name is required" });
    }

    const updated = await updateUserFullName(payload.sub, full_name.trim());
    if (!updated) {
        return res.status(404).json({ error: "User not found" });
    }

    return res.json({ user: toPublicUser(updated) });
});

export default router;

export async function authenticateToken(token: string | undefined) {
    if (!token) {
        return null;
    }
    const payload = verifyAccessToken(token);
    if (!payload) {
        return null;
    }
    const user = await findUserById(payload.sub);
    if (!user) {
        return null;
    }
    return toPublicUser(user);
}