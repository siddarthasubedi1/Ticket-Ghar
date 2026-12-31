import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { api } from "../services/api";
import { PageLoader } from "../components/ui/kit";

/** The gateway sends the browser here, but nothing in the URL is trusted: we ask our backend, which asks the gateway. */
export default function PaymentResult() {
    const { reference } = useParams();
    const [params] = useSearchParams();
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const attempts = useRef(0);

    useEffect(() => {
        let stop = false;
        const data = params.get("data"); // eSewa's signed callback payload, verified server-side
        const verify = async () => {
            try {
                const res = await api.post(`/payments/${reference}/verify/`, data ? { data } : {}, { auth: true });
                if (stop) return;
                setResult(res);
                if ((res.outcome === "pending" || res.outcome === "unverified") && attempts.current++ < 6) setTimeout(verify, 3000);
            } catch (err) { if (!stop) setError(err.message); }
        };
        verify();
        return () => { stop = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reference]);

    if (error) return <Box icon={<XCircle className="h-14 w-14 text-danger" />} title="We couldn’t check your payment" text={error} actions={<Link to="/booking" className="btn">My bookings</Link>} />;
    if (!result) return <PageLoader />;
    const { outcome, booking_code: code } = result;
    if (outcome === "confirmed" || outcome === "already_confirmed")
        return <Box icon={<CheckCircle2 className="h-14 w-14 text-success" />} title="Payment verified. Booking confirmed!" text={`Your booking ${code} is confirmed. Your digital ticket is ready.`} actions={<Link to={`/booking/${code}`} className="btn">View ticket</Link>} />;
    if (outcome === "duplicate_refund")
        return <Box icon={<CheckCircle2 className="h-14 w-14 text-success" />} title="Already paid: refund requested" text="This booking was already paid, so a full refund was requested for this second payment." actions={<Link to={`/booking/${code}`} className="btn">View ticket</Link>} />;
    if (outcome === "needs_refund")
        return <Box icon={<XCircle className="h-14 w-14 text-danger" />} title="Payment received, but the booking is no longer open" text="The booking had expired or been cancelled when your payment arrived. A full refund has been requested." actions={<Link to="/booking" className="btn">My bookings</Link>} />;
    if (outcome === "pending" || outcome === "unverified")
        return <Box icon={<Clock className="h-14 w-14 text-amber-500" />} title="Waiting for payment confirmation" text="We haven’t received confirmation from the payment provider yet. This page checks again automatically. If you already paid, your booking will confirm shortly; you can also check My bookings." actions={<Link to="/booking" className="btn-outline">My bookings</Link>} />;
    return <Box icon={<XCircle className="h-14 w-14 text-danger" />} title={outcome === "cancelled" ? "Payment cancelled" : "Payment not completed"} text="We have not received a verified payment. If money left your account, contact us with your booking code. You can try again while your hold is active." actions={<Link to={`/checkout/${code}`} className="btn">Try again</Link>} />;
}

const Box = ({ icon, title, text, actions }) => (
    <div className="page max-w-xl"><div role="status" className="card flex flex-col items-center gap-3 py-12 text-center">{icon}<h1 className="text-2xl font-extrabold">{title}</h1><p className="text-slate-600">{text}</p><div className="mt-2">{actions}</div></div></div>
);
