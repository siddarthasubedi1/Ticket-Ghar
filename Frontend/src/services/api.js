import { Api_Url } from "./apiConfig";

/* Tokens live in sessionStorage (cleared when the tab closes). The backend is always the source of truth for
   roles and permissions: nothing here grants access, it only decides what to show. */
const KEY = { access: "accessToken", refresh: "refreshToken" };

export const tokens = {
    get access() { return sessionStorage.getItem(KEY.access); },
    get refresh() { return sessionStorage.getItem(KEY.refresh); },
    set({ access, refresh }) {
        if (access) sessionStorage.setItem(KEY.access, access);
        if (refresh) sessionStorage.setItem(KEY.refresh, refresh);
    },
    clear() { sessionStorage.removeItem(KEY.access); sessionStorage.removeItem(KEY.refresh); },
};

export class ApiError extends Error {
    constructor(message, { status, code, errors } = {}) {
        super(message);
        this.status = status; this.code = code; this.errors = errors;
    }
}

let refreshing = null;
async function refreshAccess() {
    if (!tokens.refresh) return false;
    refreshing ??= fetch(`${Api_Url}/accounts/token/refresh/`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh: tokens.refresh }),
    }).then(async (res) => {
        if (!res.ok) return false;
        tokens.set(await res.json());
        return true;
    }).catch(() => false).finally(() => { refreshing = null; });
    return refreshing;
}

function messageFrom(data) {
    if (data?.detail && typeof data.detail === "string") return data.detail;
    const flat = (v) => (Array.isArray(v) ? v.flatMap(flat) : v && typeof v === "object" ? Object.values(v).flatMap(flat) : [String(v)]);
    return flat(data?.errors || data || []).filter(Boolean).join(" ");
}

export async function request(path, { method = "GET", body, auth = false, form = false, raw = false } = {}, retried = false) {
    const headers = {};
    if (!form && body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`;
    const company = auth && sessionStorage.getItem("companyId");
    if (company) headers["X-Company-Id"] = company;
    let res;
    try {
        res = await fetch(`${Api_Url}${path}`, { method, headers, body: body === undefined ? undefined : form ? body : JSON.stringify(body) });
    } catch {
        throw new ApiError("Cannot reach the server. Check your connection and try again.", { status: 0, code: "network" });
    }
    if (res.status === 401 && auth && !retried && (await refreshAccess())) return request(path, { method, body, auth, form, raw }, true);
    if (raw && res.ok) return res;
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && auth) {
        tokens.clear();
        window.dispatchEvent(new Event("auth-expired"));
        throw new ApiError("Your session has expired. Please sign in again.", { status: 401, code: "session_expired" });
    }
    if (!res.ok) throw new ApiError(messageFrom(data) || "Request failed.", { status: res.status, code: data.code, errors: data.errors });
    return data;
}

export const api = {
    get: (p, o) => request(p, o),
    post: (p, body, o) => request(p, { ...o, method: "POST", body }),
    patch: (p, body, o) => request(p, { ...o, method: "PATCH", body }),
    del: (p, o) => request(p, { ...o, method: "DELETE" }),
};

/** Works for paginated ({results}) and plain-array responses. */
export const rows = (data) => (Array.isArray(data) ? data : data?.results || []);

export const qs = (obj) => new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== "" && v != null)).toString();

export const money = (n) => `Rs. ${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
export const fmtDate = (iso, o = { dateStyle: "medium" }) => (iso ? new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Kathmandu", ...o }) : "-");
export const mediaUrl = (u) => (!u ? null : /^https?:/.test(u) ? u : `${Api_Url}${u}`);

/** "7h 30m" between two ISO timestamps. */
export const duration = (from, to) => {
    const minutes = Math.round((new Date(to) - new Date(from)) / 60000);
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
};
/** Today (or today + n days) as YYYY-MM-DD in Nepal time. */
export const nepalDate = (days = 0) => new Date(Date.now() + days * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });
