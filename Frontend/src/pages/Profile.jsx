import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateProfile } from "../services/authService";

export default function Profile() {
    const { user, reload } = useAuth();
    const [form, setForm] = useState({ first_name: user.first_name, last_name: user.last_name, phone: user.phone || "", gender: user.gender });
    const [state, setState] = useState({ busy: false, msg: "", err: "" });
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
    const save = async (e) => {
        e.preventDefault(); setState({ busy: true, msg: "", err: "" });
        try { await updateProfile(form); await reload(); setState({ busy: false, msg: "Profile saved.", err: "" }); }
        catch (err) { setState({ busy: false, msg: "", err: err.message }); }
    };
    return (
        <div className="page max-w-2xl">
            <h1 className="text-3xl font-extrabold">Your account</h1>
            <nav aria-label="Account" className="grid gap-3 sm:grid-cols-2">
                <Link to="/booking" className="card card-link"><p className="font-extrabold">My bookings</p><p className="text-sm text-slate-600">Tickets, payments, cancellations and refunds.</p></Link>
                <Link to="/change-password" className="card card-link"><p className="font-extrabold">Password</p><p className="text-sm text-slate-600">Change your password. You will sign in again.</p></Link>
            </nav>
            <form onSubmit={save} className="card grid gap-4 sm:grid-cols-2">
                <h2 className="text-lg font-extrabold sm:col-span-2">Personal information</h2>
                {state.msg && <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-sm text-emerald-800 sm:col-span-2">{state.msg}</p>}
                {state.err && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700 sm:col-span-2">{state.err}</p>}
                <label className="label">First name<input className="field mt-1" required value={form.first_name} onChange={set("first_name")} /></label>
                <label className="label">Last name<input className="field mt-1" required value={form.last_name} onChange={set("last_name")} /></label>
                <label className="label">Email<input className="field mt-1 bg-slate-50" disabled value={user.email} /></label>
                <label className="label">Phone<input className="field mt-1" inputMode="numeric" pattern="9[78][0-9]{8}" placeholder="98XXXXXXXX" value={form.phone} onChange={set("phone")} /></label>
                <label className="label">Gender<select className="field mt-1" value={form.gender} onChange={set("gender")}><option value="M">Male</option><option value="F">Female</option><option value="O">Other</option><option value="N">Prefer not to say</option></select></label>
                <div className="sm:col-span-2"><button className="btn" disabled={state.busy}>{state.busy ? "Saving..." : "Save changes"}</button></div>
            </form>
        </div>
    );
}
