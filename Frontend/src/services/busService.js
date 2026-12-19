
import { Api_Url } from "./apiConfig";

// Gets a new access token using the refresh token. Returns true on success.
async function refreshAccess() {
    const refresh = sessionStorage.getItem("refreshToken");
    if (!refresh) return false;
    const res = await fetch(`${Api_Url}/accounts/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    sessionStorage.setItem("accessToken", data.access);
    if (data.refresh) sessionStorage.setItem("refreshToken", data.refresh);
    return true;
}

async function request(path, options = {}, retried = false) {
    const token = sessionStorage.getItem("accessToken");
    const res = await fetch(`${Api_Url}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.auth && token && { Authorization: `Bearer ${token}` }),
        },
    });
    if (res.status === 401 && options.auth && !retried && (await refreshAccess())) {
        return request(path, options, true);
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error("Please sign in again to continue.");
    if (!res.ok) {
        const text = Object.values(data)
            .flat()
            .map((v) => (typeof v === "string" ? v : JSON.stringify(v)));
        throw new Error(text.join(" ") || "Request failed.");
    }
    return data;
}

export const searchBuses = async (query) => {
    const data = await request(`/transport/buses/?${query}`);
    return data.results ?? data;
};

export const getSeats = (tripId) => request(`/bookings/trips/${tripId}/seats/`);

export const holdSeats = (body) =>
    request("/bookings/hold/", { method: "POST", auth: true, body: JSON.stringify(body) });