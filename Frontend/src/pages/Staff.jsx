import { useState } from "react";
import { ExternalLink, ScanLine } from "lucide-react";
import { Api_Url } from "../services/apiConfig";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

/** Staff area: ticket verification and shortcuts to Django Admin (where companies, bookings, payments and refunds are managed). */
export default function Staff() {
    const { user } = useAuth();
    const [token, setToken] = useState("");
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const verify = async (e) => {
        e.preventDefault(); setError(""); setResult(null);
        try { setResult(await api.post("/bookings/verify-ticket/", { token: token.trim() }, { auth: true })); } catch (err) { setError(err.message); }
    };
    const adminLinks = [["providers/serviceprovider/", "Companies & onboarding"], ["bookings/booking/", "Bookings"], ["payments/payment/", "Payments"], ["payments/refund/", "Refund requests"], ["support/contactmessage/", "Contact messages"]];
    return (
        <div className="page max-w-3xl">
            <h1 className="text-3xl font-extrabold">Staff area</h1>
            <p className="text-slate-600">Signed in as {user.email} ({user.role === "ADMIN" ? "Platform admin" : "Ticket agent"}). What you can open in Django Admin depends on your assigned permissions.</p>
            <section className="card"><h2 className="mb-3 text-lg font-extrabold">Manage in Django Admin</h2>
                <div className="grid gap-2 sm:grid-cols-2">{adminLinks.map(([p, n]) => <a key={p} href={`${Api_Url}/admin/${p}`} target="_blank" rel="noreferrer" className="btn-outline justify-between">{n}<ExternalLink className="h-4 w-4" aria-hidden="true" /></a>)}</div></section>
            <section className="card"><h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><ScanLine className="h-5 w-5" aria-hidden="true" />Verify a ticket</h2>
                <form onSubmit={verify} className="space-y-3"><label className="label">Ticket code (QR text)<textarea className="field mt-1 h-24 py-2 font-mono text-xs" required value={token} onChange={(e) => setToken(e.target.value)} /></label>
                    <button className="btn">Verify</button></form>
                {error && <p role="alert" className="mt-3 rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">{error}</p>}
                {result && <p role="status" className={`mt-3 rounded-xl px-4 py-3 text-sm font-semibold ${result.valid ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`}>{result.valid ? `Valid ticket ${result.code}: ${result.passengers?.join(", ")} (${result.quantity})` : `Not valid (${result.status || result.detail})`}</p>}</section>
        </div>
    );
}
