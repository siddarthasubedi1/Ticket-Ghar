import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Printer } from "lucide-react";
import { api, money } from "../services/api";
import { Api_Url } from "../services/apiConfig";
import { tokens } from "../services/api";
import useFetch from "../hooks/fetch";
import { Badge, ErrorState, Modal, PageLoader } from "../components/ui/kit";
import { BookingSummary } from "../components/booking/BookingSummary";

function QR({ code }) {
    const [src, setSrc] = useState(null);
    useEffect(() => {
        let url;
        fetch(`${Api_Url}/bookings/${code}/ticket/qr/`, { headers: { Authorization: `Bearer ${tokens.access}` } })
            .then((r) => (r.ok ? r.blob() : Promise.reject()))
            .then((b) => { url = URL.createObjectURL(b); setSrc(url); }).catch(() => setSrc(null));
        return () => url && URL.revokeObjectURL(url);
    }, [code]);
    return src ? <img src={src} alt={`QR code for booking ${code}`} className="h-40 w-40" /> : <div className="skeleton h-40 w-40 rounded-xl" />;
}

export default function BookingDetail() {
    const { code } = useParams();
    const { data: b, loading, error, reload } = useFetch(() => api.get(`/bookings/${code}/`, { auth: true }), [code]);
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState("");

    if (loading) return <PageLoader />;
    if (error) return <div className="page"><ErrorState message={error} onRetry={reload} /></div>;

    const cancel = async () => {
        setBusy(true);
        try {
            const res = await api.post(`/bookings/${code}/cancel/`, {}, { auth: true });
            setMsg(res.refund ? `Booking cancelled. A refund of ${money(res.refund.amount)} (${res.refund.percent}%) has been requested and will be processed by our team.` : "Booking cancelled. No refund applies under the operator’s cancellation policy.");
            setConfirming(false); reload();
        } catch (err) { setMsg(err.message); setConfirming(false); } finally { setBusy(false); }
    };

    return (
        <div className="page max-w-3xl">
            <Link to="/booking" className="text-sm font-semibold underline">← My bookings</Link>
            {msg && <p role="status" className="rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">{msg}</p>}
            <BookingSummary booking={b} />
            <div className="card flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm">Payment: <Badge status={b.paid ? "PAID" : b.refund ? "REFUNDED" : "UNPAID"} /></p>
                {b.refund && <p className="text-sm">Refund {money(b.refund.amount)} ({b.refund.percent}%) · <Badge status={b.refund.status} /></p>}
            </div>
            {b.status === "CONFIRMED" && (
                <section className="card flex flex-wrap items-center gap-6 print:shadow-none" aria-label="Digital ticket">
                    <QR code={b.code} />
                    <div className="flex-1">
                        <h2 className="text-xl font-extrabold">Digital ticket</h2>
                        <p className="text-sm text-slate-600">Show this QR code at boarding or check-in. Reference <b>{b.code}</b>.</p>
                        <button onClick={() => window.print()} className="btn-outline btn-sm mt-3 print:hidden"><Printer className="h-4 w-4" />Print ticket</button>
                    </div>
                </section>
            )}
            <div className="flex flex-wrap gap-3 print:hidden">
                {b.status === "PENDING" && <Link to={`/checkout/${b.code}`} className="btn">Complete payment</Link>}
                {["PENDING", "CONFIRMED"].includes(b.status) && <button className="btn-outline" onClick={() => setConfirming(true)}>Cancel booking</button>}
            </div>
            <Modal open={confirming} title="Cancel this booking?" onClose={() => setConfirming(false)}>
                <p className="text-sm text-slate-600">{b.status === "CONFIRMED" ? "Your refund depends on how close you are to departure, as set by the operator’s cancellation policy." : "Your held places will be released."}</p>
                <div className="mt-5 flex justify-end gap-3"><button className="btn-outline btn-sm" onClick={() => setConfirming(false)}>Keep booking</button>
                    <button className="btn-navy btn-sm" onClick={cancel} disabled={busy}>{busy ? "Cancelling..." : "Yes, cancel"}</button></div>
            </Modal>
        </div>
    );
}
