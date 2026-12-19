import { Api_Url } from "./apiConfig";

async function request(path, options = {}) {
    const token = sessionStorage.getItem("accessToken");
    const res = await fetch(`${Api_Url}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.auth && token && { Authorization: `Bearer ${token}` }),
        },
    });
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

export const searchBuses = (query) => request(`/transport/buses/?${query}`);

export const getSeats = (tripId) => request(`/bookings/trips/${tripId}/seats/`);

export const holdSeats = (body) =>
    request("/bookings/hold/", { method: "POST", auth: true, body: JSON.stringify(body) });