import React, { createContext, useContext, useEffect, useState } from "react";
import type { AuthSession, AuthUser } from "../types/auth";
import { getServerUrl } from "../utils/serverUrl";

interface AuthContextType {
    user: AuthUser | null;
    session: AuthSession | null;
    loading: boolean;
    signInWithEmail: (email: string, password: string) => Promise<void>;
    signUpWithEmail: (email: string, password: string, name: string) => Promise<void>;
    signOut: () => Promise<void>;
    updateProfile: (data: { full_name?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}

interface AuthProviderProps {
    children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [session, setSession] = useState<AuthSession | null>(null);
    const [loading, setLoading] = useState(true);
    const serverUrl = getServerUrl();

    useEffect(() => {
        const checkSession = async () => {
            const token = localStorage.getItem("dream_access_token");
            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const res = await fetch(`${serverUrl}/auth/me`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (res.ok) {
                    const data = await res.json();
                    if (data.user) {
                        setUser(data.user);
                        setSession({ access_token: token, user: data.user });
                    } else {
                        throw new Error("Invalid session");
                    }
                } else {
                    throw new Error("Session check failed");
                }
            } catch (error) {
                console.error("Session verification failed:", error);
                localStorage.removeItem("dream_access_token");
                setUser(null);
                setSession(null);
            } finally {
                setLoading(false);
            }
        };

        checkSession();
    }, [serverUrl]);

    const signInWithEmail = async (email: string, password: string) => {
        const res = await fetch(`${serverUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Login failed");

        if (data.session) {
            localStorage.setItem("dream_access_token", data.session.access_token);
            setSession(data.session);
            setUser(data.session.user);
        }
    };

    const signUpWithEmail = async (email: string, password: string, name: string) => {
        const res = await fetch(`${serverUrl}/auth/signup`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, name }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Signup failed");

        if (data.session) {
            localStorage.setItem("dream_access_token", data.session.access_token);
            setSession(data.session);
            setUser(data.session.user);
        }
    };

    const signOut = async () => {
        const token = localStorage.getItem("dream_access_token");
        if (token) {
            try {
                await fetch(`${serverUrl}/auth/logout`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
            } catch (error) {
                console.error("Logout error:", error);
            }
        }

        localStorage.removeItem("dream_access_token");
        setUser(null);
        setSession(null);
    };

    const updateProfile = async (data: { full_name?: string }) => {
        const token = localStorage.getItem("dream_access_token");
        if (!token) {
            throw new Error("Not signed in");
        }

        const res = await fetch(`${serverUrl}/auth/profile`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(data),
        });

        const body = await res.json();
        if (!res.ok) {
            throw new Error(body.error || "Failed to update profile");
        }

        if (body.user) {
            setUser(body.user);
            setSession((prev) =>
                prev ? { ...prev, user: body.user } : { access_token: token, user: body.user },
            );
        }
    };

    const value = {
        user,
        session,
        loading,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        updateProfile,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}