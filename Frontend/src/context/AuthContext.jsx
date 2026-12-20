import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchProfile, loginUser, logoutUser } from "../services/authService";
import { tokens } from "../services/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/** Where each backend-reported role lands after login. */
export const homeFor = (user) => {
    if (!user) return "/login";
    if (user.must_change_password) return "/change-password";
    if (user.role === "COMPANY") return "/company";
    if (user.role === "ADMIN" || user.role === "AGENT") return "/staff";
    return "/";
};

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [ready, setReady] = useState(!tokens.access);

    const load = useCallback(async () => {
        if (!tokens.access) { setUser(null); setReady(true); return null; }
        try {
            const profile = await fetchProfile();
            setUser(profile);
            return profile;
        } catch {
            setUser(null);
            return null;
        } finally {
            setReady(true);
        }
    }, []);

    useEffect(() => {
        load();
        const expired = () => { tokens.clear(); setUser(null); };
        window.addEventListener("auth-expired", expired);
        window.addEventListener("auth-changed", load);
        return () => { window.removeEventListener("auth-expired", expired); window.removeEventListener("auth-changed", load); };
    }, [load]);

    const login = useCallback(async (credentials) => {
        const data = await loginUser(credentials);
        tokens.set(data.tokens);
        sessionStorage.removeItem("companyId");
        setUser(data.user);
        return data.user;
    }, []);

    const logout = useCallback(async () => {
        try { await logoutUser(); } catch { /* token may already be invalid */ }
        tokens.clear();
        sessionStorage.removeItem("companyId");
        setUser(null);
    }, []);

    const value = useMemo(() => ({ user, ready, login, logout, reload: load }), [user, ready, login, logout, load]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
