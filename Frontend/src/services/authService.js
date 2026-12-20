import { api, tokens } from "./api";

// Kept for older imports: registration/login now also store the tokens.
const registerUser = async (form) => {
    const data = await api.post("/accounts/register/", form);
    tokens.set(data.tokens);
    window.dispatchEvent(new Event("auth-changed"));
    return data;
};

export const loginUser = (form) => api.post("/accounts/login/", form);
export const logoutUser = () => (tokens.refresh ? api.post("/accounts/logout/", { refresh: tokens.refresh }, { auth: true }) : Promise.resolve());
export const fetchProfile = () => api.get("/accounts/profile/", { auth: true });
export const updateProfile = (body) => api.patch("/accounts/profile/", body, { auth: true });
export const changePassword = (body) => api.post("/accounts/change-password/", body, { auth: true });
export const requestPasswordReset = (email) => api.post("/accounts/password-reset/", { email });
export const confirmPasswordReset = (body) => api.post("/accounts/password-reset/confirm/", body);
export const validateInvite = (token) => api.post("/providers/invitations/validate/", { token });
export const acceptInvite = (body) => api.post("/providers/invitations/accept/", body);

export default registerUser;
