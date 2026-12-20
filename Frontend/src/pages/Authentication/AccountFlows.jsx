import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { acceptInvite, changePassword, confirmPasswordReset, requestPasswordReset, validateInvite } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { ErrorState, PageLoader } from "../../components/ui/kit";
import useFetch from "../../hooks/fetch";
import AuthShell, { Alert } from "./AuthShell";

function PasswordFields({ form, setForm, withOld }) {
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
    return (
        <>
            {withOld && <label className="label">Current (temporary) password<input className="field mt-1" type="password" autoComplete="current-password" required value={form.old_password || ""} onChange={set("old_password")} /></label>}
            <label className="label">New password<input className="field mt-1" type="password" autoComplete="new-password" minLength={8} required value={form.password || ""} onChange={set("password")} /></label>
            <label className="label">Confirm new password<input className="field mt-1" type="password" autoComplete="new-password" required value={form.password2 || ""} onChange={set("password2")} /></label>
            <p className="text-xs text-slate-500">At least 8 characters. Avoid common or all-numeric passwords.</p>
        </>
    );
}

function useSubmit(action) {
    const [state, setState] = useState({ busy: false, error: "", done: "" });
    const run = async (e) => {
        e.preventDefault();
        setState({ busy: true, error: "", done: "" });
        try { setState({ busy: false, error: "", done: (await action()) || "Done." }); }
        catch (err) { setState({ busy: false, error: err.message, done: "" }); }
    };
    return [state, run];
}

export function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [state, run] = useSubmit(async () => { await requestPasswordReset(email.trim()); return "If that email is registered, a reset link is on its way. Check your inbox."; });
    return (
        <AuthShell title="Reset your password." footer={<Link to="/login" className="font-semibold text-navy underline">Back to sign in</Link>}>
            <h1 className="mb-6 text-3xl font-extrabold">Forgot password</h1>
            <form onSubmit={run} className="flex flex-col gap-4">
                <Alert>{state.error}</Alert><Alert tone="green">{state.done}</Alert>
                <label className="label">Email<input className="field mt-1" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                <button className="btn" disabled={state.busy || !email}>{state.busy ? "Sending..." : "Send reset link"}</button>
            </form>
        </AuthShell>
    );
}

export function ResetPassword() {
    const token = useSearchParams()[0].get("token") || "";
    const [form, setForm] = useState({});
    const navigate = useNavigate();
    const [state, run] = useSubmit(async () => { await confirmPasswordReset({ token, ...form }); setTimeout(() => navigate("/login"), 1500); return "Password updated. Redirecting to sign in..."; });
    return (
        <AuthShell title="Choose a new password." footer={<Link to="/login" className="font-semibold text-navy underline">Back to sign in</Link>}>
            <h1 className="mb-6 text-3xl font-extrabold">New password</h1>
            {!token ? <Alert>This reset link is missing its token. Request a new one.</Alert> : (
                <form onSubmit={run} className="flex flex-col gap-4">
                    <Alert>{state.error}</Alert><Alert tone="green">{state.done}</Alert>
                    <PasswordFields form={form} setForm={setForm} />
                    <button className="btn" disabled={state.busy}>{state.busy ? "Saving..." : "Set password"}</button>
                </form>
            )}
        </AuthShell>
    );
}

export function AcceptInvite() {
    const token = useSearchParams()[0].get("token") || "";
    const navigate = useNavigate();
    const { data, loading, error } = useFetch(() => (token ? validateInvite(token) : Promise.reject(new Error("This invitation link is missing its token."))), [token]);
    const [form, setForm] = useState({});
    const [state, run] = useSubmit(async () => { await acceptInvite({ token, ...form }); setTimeout(() => navigate("/login"), 1500); return "Account activated. Redirecting to sign in..."; });
    if (loading) return <PageLoader />;
    if (error) return <div className="page max-w-lg"><ErrorState message={error} /><p className="text-center text-sm">Ask the TicketGhar team to send a new invitation.</p></div>;
    return (
        <AuthShell title="Activate your company account." subtitle={`You have been invited to manage ${data.company} on TicketGhar.`}>
            <h1 className="mb-2 text-3xl font-extrabold">Set your password</h1>
            <p className="mb-6 text-sm text-slate-600">{data.company} · {data.email}</p>
            <form onSubmit={run} className="flex flex-col gap-4">
                <Alert>{state.error}</Alert><Alert tone="green">{state.done}</Alert>
                <PasswordFields form={form} setForm={setForm} />
                <button className="btn" disabled={state.busy}>{state.busy ? "Activating..." : "Activate account"}</button>
            </form>
        </AuthShell>
    );
}

/** Forced first-login page: until this succeeds the API rejects every other protected call. */
export function ChangePassword() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({});
    const forced = user?.must_change_password;
    const [state, run] = useSubmit(async () => {
        await changePassword(form);
        await logout(); // the backend revoked old tokens; sign in again with the new password
        navigate("/login", { replace: true });
        return "Password changed.";
    });
    return (
        <AuthShell title={forced ? "One more step." : "Change password."} subtitle={forced ? "For your security, replace the temporary password before continuing." : undefined}>
            <h1 className="mb-6 text-3xl font-extrabold">Change password</h1>
            <form onSubmit={run} className="flex flex-col gap-4">
                {forced && <Alert tone="green">You must change your temporary password before you can use TicketGhar.</Alert>}
                <Alert>{state.error}</Alert>
                <PasswordFields form={form} setForm={setForm} withOld />
                <button className="btn" disabled={state.busy}>{state.busy ? "Saving..." : "Change password"}</button>
                <button type="button" className="text-sm font-semibold underline" onClick={async () => { await logout(); navigate("/login"); }}>Sign out instead</button>
            </form>
        </AuthShell>
    );
}
