import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AuthContext } from "./auth-context";
import type { User } from "../../shared/types";

const API_URL = "/api";

async function readResponse(response: Response) {
  const body = (await response.json().catch(() => ({}))) as {
    user?: User | null;
    message?: string;
  };
  if (!response.ok) {
    throw new Error(body.message ?? "The authentication request failed.");
  }
  return body;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    async function loadSession() {
      try {
        const response = await fetch(`${API_URL}/auth/session`, {
          credentials: "same-origin",
          signal: controller.signal,
        });
        const body = await readResponse(response);
        setUser(body.user ?? null);
      } catch {
        if (!controller.signal.aborted) setUser(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadSession();
    return () => controller.abort();
  }, []);

  const login = useCallback(
    async (email: string, password: string, role: "customer" | "admin") => {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });
      const body = await readResponse(response);
      setUser(body.user ?? null);
    },
    [],
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      const response = await fetch(`${API_URL}/auth/signup`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const body = await readResponse(response);
      setUser(body.user ?? null);
    },
    [],
  );

  const signOut = useCallback(async () => {
    const response = await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "same-origin",
    });
    await readResponse(response);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
