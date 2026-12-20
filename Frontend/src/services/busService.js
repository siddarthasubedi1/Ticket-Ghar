import { api, qs, rows } from "./api";

export const searchBuses = async (query) => rows(await api.get(`/transport/buses/?${query}`));
export const searchFlights = async (query) => rows(await api.get(`/transport/flights/?${query}`));
export const getSeats = (tripId) => api.get(`/bookings/trips/${tripId}/seats/`);
export const holdSeats = (body) => api.post("/bookings/hold/", body, { auth: true });
export const holdCapacity = (body) => api.post("/bookings/hold-capacity/", body, { auth: true });
export { qs };
