import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, token } from "./api";
import type { Role, User } from "./types";

interface Auth {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { name: string; email: string; phone: string; password: string; role: Role }) => Promise<User>;
  logout: () => void;
  setUser: (user: User) => void;
}

const Context = createContext<Auth>(null!);
export const useAuth = () => useContext(Context);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!token.get());

  const logout = () => {
    token.clear();
    setUser(null);
  };

  useEffect(() => {
    window.addEventListener("careconnect:logout", logout);
    if (token.get()) {
      api<User>("/auth/me")
        .then(setUser)
        .catch(() => {})
        .finally(() => setReady(true));
    }
    return () => window.removeEventListener("careconnect:logout", logout);
  }, []);

  const start = async (path: string, body: unknown) => {
    const res = await api<{ token: string; user: User }>(path, { body });
    token.set(res.token);
    setUser(res.user);
    return res.user;
  };

  return (
    <Context.Provider
      value={{
        user,
        ready,
        logout,
        setUser,
        login: (email, password) => start("/auth/login", { email, password }),
        register: (data) => start("/auth/register", data),
      }}
    >
      {children}
    </Context.Provider>
  );
}
