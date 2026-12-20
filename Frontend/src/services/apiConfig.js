// Backend base URL. Set VITE_API_URL in Frontend/.env for other environments.
export const Api_Url = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
