import { useState } from "react";
import { ExternalLink, ScanLine } from "lucide-react";
import { Api_Url } from "../services/apiConfig";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

/** Admin area: ticket verification and shortcuts to Django Admin (where companies, bookings, payments and refunds are managed). */
export default function Staff() {
    const { user } = useAuth();
    const [token, setToken] = useState("");
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const verify = async (e) => {
        e.preventDefault(); setError(""); setResult(null);
        try { setResult(await api.post("/bookings/verify-ticket/", { token: token.trim() }, { auth: true })); } catch (err) { setError(err.message); }
    };
    const groups = [
        ["Customers and companies", [["accounts/user/", "Customer accounts"], ["providers/serviceprovider/add/", "Add a company"], ["providers/serviceprovider/", "Companies and approvals"], ["providers/providermembership/", "Company members"], ["providers/changerequest/", "Company requests"]]],
        ["Services", [["transport/vehicle/", "Vehicles"], ["transport/route/", "Routes"], ["transport/trip/", "Trips"], ["activities/activity/", "Activities"], ["packages/package/", "Travel packages"]]],
        ["Money and bookings", [["bookings/booking/", "Bookings and passengers"], ["payments/payment/", "Payments"], ["payments/refund/", "Refund requests"]]],
        ["Content and support", [["catalog/destination/", "Destinations"], ["catalog/review/", "Reviews"], ["catalog/cancellationrule/", "Cancellation rules"], ["support/contactmessage/", "Contact messages"]]],
    ];
    return (
        <div className="page max-w-3xl">
            <h1 className="text-3xl font-extrabold">Admin area</h1>
            <p className="text-slate-600">Signed in as {user.email} (Platform admin).</p>
            <p className="text-sm text-slate-600">Each link opens Django admin, which asks you to sign in separately. To onboard a company: add the company with its owner, then approve it.</p>
            <div className="grid gap-4 sm:grid-cols-2">
                {groups.map(([title, links]) => (
                    <section key={title} className="card"><h2 className="mb-2 text-lg font-extrabold">{title}</h2>
                        <ul className="divide-y divide-line">{links.map(([p, n]) => <li key={p}><a href={`${Api_Url}/admin/${p}`} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 py-2.5 text-sm font-semibold hover:text-brand-dark">{n}<ExternalLink className="h-4 w-4" aria-hidden="true" /></a></li>)}</ul></section>))}
            </div>
            <section className="card"><h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><ScanLine className="h-5 w-5" aria-hidden="true" />Verify a ticket</h2>
                <form onSubmit={verify} className="space-y-3"><label className="label">Ticket code (QR text)<textarea className="field mt-1 h-24 py-2 font-mono text-xs" required value={token} onChange={(e) => setToken(e.target.value)} /></label>
                    <button className="btn">Verify</button></form>
                {error && <p role="alert" className="mt-3 rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">{error}</p>}
                {result && <p role="status" className={`mt-3 rounded-xl px-4 py-3 text-sm font-semibold ${result.valid ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`}>{result.valid ? `Valid ticket ${result.code}: ${result.passengers?.join(", ")} (${result.quantity})` : `Not valid (${result.status || result.detail})`}</p>}</section>
        </div>
    );
}