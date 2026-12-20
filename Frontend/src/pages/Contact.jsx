import { useState } from "react";
import { api } from "../services/api";

export default function Contact() {
    const [form, setForm] = useState({ name: "", email: "", message: "" });
    const [state, setState] = useState({ busy: false, error: "", done: false });
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
    const submit = async (e) => {
        e.preventDefault();
        setState({ busy: true, error: "", done: false });
        try { await api.post("/support/contact/", form); setState({ busy: false, error: "", done: true }); setForm({ name: "", email: "", message: "" }); }
        catch (err) { setState({ busy: false, error: err.message, done: false }); }
    };
    return (
        <div className="page max-w-2xl">
            <h1 className="text-3xl font-extrabold">Contact us</h1>
            <p className="text-slate-600">Questions about a booking, a refund or listing your company? Send us a message and we’ll reply by email.</p>
            <form onSubmit={submit} className="card space-y-4">
                {state.done && <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-sm text-emerald-800">Thanks! Your message has been sent.</p>}
                {state.error && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">{state.error}</p>}
                <label className="label">Name<input className="field mt-1" required value={form.name} onChange={set("name")} /></label>
                <label className="label">Email<input className="field mt-1" type="email" required value={form.email} onChange={set("email")} /></label>
                <label className="label">Message<textarea className="field mt-1 h-36 py-3" required minLength={10} value={form.message} onChange={set("message")} /></label>
                <button className="btn" disabled={state.busy}>{state.busy ? "Sending..." : "Send message"}</button>
            </form>
        </div>
    );
}
