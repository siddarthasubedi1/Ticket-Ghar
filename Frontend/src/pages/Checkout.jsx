import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { Clock } from "lucide-react";
import { api, fmtDate, money } from "../services/api";
import useFetch from "../hooks/fetch";
import { ErrorState, PageLoader } from "../components/ui/kit";
import Steps from "../components/booking/Steps";
import { BookingSummary } from "../components/booking/BookingSummary";

const GATEWAYS = [["ESEWA", "eSewa", "Pay with your eSewa wallet"], ["KHALTI", "Khalti", "Pay with Khalti wallet or banking"], ["CASH", "Cash in hand", "Book now, pay cash later"]];

function useCountdown(iso) {
    const [left, setLeft] = useState(() => (iso ? new Date(iso) - Date.now() : 0));
    useEffect(() => {
        if (!iso) return undefined;
        const id = setInterval(() => setLeft(new Date(iso) - Date.now()), 1000);
        return () => clearInterval(id);
    }, [iso]);
    return Math.max(Math.floor(left / 1000), 0);
}

function redirectToGateway({ action, method, fields }) {
    if (method === "GET") { window.location.assign(action); return; }
    const form = document.createElement("form");
    form.method = "POST"; form.action = action;
    Object.entries(fields).forEach(([k, v]) => { const i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = v; form.appendChild(i); });
    document.body.appendChild(form);
    form.submit();
}

export default function Checkout() {
    const { code } = useParams();
    const navigate = useNavigate();
    const { data: booking, loading, error, reload } = useFetch(() => api.get(`/bookings/${code}/`, { auth: true }), [code]);
    const [gateway, setGateway] = useState("ESEWA");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const secs = useCountdown(booking?.expires_at);

    if (loading) return <PageLoader />;
    if (error) return <div className="page"><ErrorState message={error} onRetry={reload} /></div>;
    if (booking.status === "CONFIRMED") return <Navigate to={`/booking/${code}`} replace />;
    const expired = booking.status !== "PENDING" || secs === 0;

    const pay = async () => {
        setBusy(true); setMessage("");
        try {
            const res = await api.post("/payments/initiate/", { booking_code: code, gateway }, { auth: true });
            if (res.redirect) redirectToGateway(res.redirect);
            else navigate(`/booking/${code}`, { replace: true });
        } catch (err) { setMessage(err.message); setBusy(false); }
    };

    return (
        <div className="page max-w-3xl">
            <Steps current={1} />
            <h1 className="text-3xl font-extrabold">Review and pay</h1>
            {expired ? (
                <div role="alert" className="card text-center">
                    <p className="text-lg font-bold">This hold has expired.</p>
                    <p className="mt-1 text-slate-600">Unpaid places are released when the hold time runs out.</p>
                    <Link to="/" className="btn mt-4">Search again</Link>
                </div>
            ) : (
                <>
                    <p role="timer" className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
                        <Clock className="h-4 w-4" aria-hidden="true" />Your booking is held for {String(Math.floor(secs / 60)).padStart(2, "0")}:{String(secs % 60).padStart(2, "0")}
                    </p>
                    <BookingSummary booking={booking} />
                    <fieldset className="card">
                        <legend className="px-1 text-lg font-extrabold">Payment method</legend>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                            {GATEWAYS.map(([id, name, hint]) => (
                                <label key={id} className={`cursor-pointer rounded-xl border-2 p-4 transition ${gateway === id ? "border-brand bg-orange-50" : "border-slate-200 hover:border-slate-400"}`}>
                                    <input type="radio" name="gateway" className="sr-only" checked={gateway === id} onChange={() => setGateway(id)} />
                                    <span className="block font-bold">{name}</span><span className="text-sm text-slate-600">{hint}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    {message && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">{message}</p>}
                    <button className="btn w-full" onClick={pay} disabled={busy}>{busy ? "Redirecting to payment..." : gateway === "CASH" ? "Book with cash" : `Pay ${money(booking.total_amount)}`}</button>
                    <p className="text-center text-xs text-slate-500">{gateway === "CASH" ? "Your booking is confirmed now and you pay the cash later." : "You will go to the payment provider. The booking is confirmed only after TicketGhar verifies the payment."} Hold ends {fmtDate(booking.expires_at, { timeStyle: "short" })}.</p>
                </>
            )}
        </div>
    );
}
