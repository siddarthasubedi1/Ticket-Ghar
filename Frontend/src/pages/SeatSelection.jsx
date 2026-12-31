import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import SeatGrid from "../components/seats/SeatGrid";
import PassengerForm from "../components/seats/PassengerForm";
import { ErrorState, PageLoader } from "../components/ui/kit";
import useFetch from "../hooks/fetch";
import { useAuth } from "../context/AuthContext";
import { getSeats, holdSeats } from "../services/busService";
import { api, fmtDate, money } from "../services/api";
import Steps from "../components/booking/Steps";

export default function SeatSelection() {
    const { tripId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { data: seats, loading, error, reload } = useFetch(() => getSeats(tripId), [tripId]);
    const { data: trip } = useFetch(() => api.get(`/transport/trips/${tripId}/`), [tripId]);
    const [selected, setSelected] = useState([]);
    const [people, setPeople] = useState({});
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    const toggle = (id) => setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.length < 6 ? [...ids, id] : ids));

    const submit = async (e) => {
        e.preventDefault();
        if (!user) return navigate("/login", { state: { from: location.pathname } });
        setSaving(true); setMessage("");
        try {
            const booking = await holdSeats({ trip_id: Number(tripId), passengers: selected.map((id) => ({ ...people[id], trip_seat_id: id })) });
            navigate(`/checkout/${booking.code}`, { replace: true });
        } catch (err) {
            setMessage(err.message); reload(); setSelected([]);
        } finally { setSaving(false); }
    };

    // Only the first load shows a spinner, so a failed hold keeps its error message on screen.
    if (loading && !seats) return <PageLoader />;
    if (error) return <div className="page"><ErrorState message={error} onRetry={reload} /></div>;

    return (
        <form onSubmit={submit} className="page">
            <Steps current={0} />
            <h1 className="text-3xl font-extrabold">Choose your seats</h1>
            {trip && <p className="text-slate-600">{trip.operator}: {trip.origin} to {trip.destination}, {fmtDate(trip.departure_at, { dateStyle: "medium", timeStyle: "short" })}</p>}
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
                <div className="space-y-4">
                    <SeatGrid seats={seats || []} selected={selected} onToggle={toggle} />
                    {selected.map((id) => (
                        <PassengerForm key={id} seatNumber={seats.find((s) => s.id === id)?.seat_number} value={people[id] || {}}
                            onChange={(value) => setPeople((all) => ({ ...all, [id]: value }))} />
                    ))}
                </div>
                <aside className="card space-y-3 lg:sticky lg:top-24" aria-label="Fare summary">
                    <h2 className="text-lg font-extrabold">Your selection</h2>
                    <p className="text-sm text-slate-600">{selected.length ? `Seats ${selected.map((id) => seats.find((s) => s.id === id)?.seat_number).join(", ")}` : "Select up to 6 seats."}</p>
                    {trip && <p className="flex justify-between border-t border-line pt-3 font-extrabold"><span>Total ({selected.length} × {money(trip.fare)})</span><span>{money(trip.fare * selected.length)}</span></p>}
                    {message && <p role="alert" className="notice-error">{message}</p>}
                    <button className="btn w-full" disabled={!selected.length || saving}>{saving ? "Holding seats..." : user ? "Continue to payment" : "Sign in to continue"}</button>
                    <p className="text-xs text-slate-500">Seats are held for a few minutes while you pay. The payment page shows the exact time left.</p>
                </aside>
            </div>
        </form>
    );
}
