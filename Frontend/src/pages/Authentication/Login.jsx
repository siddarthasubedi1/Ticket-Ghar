import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../../context/AuthContext";
import AuthShell, { Alert } from "./AuthShell";

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const from = useLocation().state?.from;
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setError(""); setLoading(true);
        try {
            const user = await login({ email: form.email.trim(), password: form.password });
            // Role-aware landing page. A "from" page is honoured only for customers.
            navigate(user.role === "CUSTOMER" && from ? from : homeFor(user), { replace: true });
        } catch (err) {
            setError(err.message || "Login failed.");
        } finally { setLoading(false); }
    };

    return (
        <AuthShell title="Welcome back." footer={<>New here? <Link to="/register" className="font-semibold text-navy underline">Create an account</Link></>}>
            <h1 className="mb-6 text-3xl font-extrabold">Sign in</h1>
            <form onSubmit={submit} className="flex flex-col gap-4">
                <Alert>{error}</Alert>
                <label className="label">Email
                    <input className="field mt-1" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </label>
                <label className="label">Password
                    <input className="field mt-1" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </label>
                <Link to="/forgot-password" className="self-end text-sm font-semibold text-brand-dark underline">Forgot password?</Link>
                <button className="btn" disabled={loading || !form.email || !form.password}>{loading ? "Signing in..." : "Sign in"}</button>
            </form>
        </AuthShell>
    );
}
