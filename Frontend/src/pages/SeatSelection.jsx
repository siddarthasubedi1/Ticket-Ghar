import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import SeatGrid from "../components/seats/SeatGrid";
import PassengerForm from "../components/seats/PassengerForm";
import { ErrorState, PageLoader } from "../components/ui/kit";
import useFetch from "../hooks/fetch";
import { useAuth } from "../context/AuthContext";
import { getSeats, holdSeats } from "../services/busService";

export default function SeatSelection() {
    const { tripId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { data: seats, loading, error, reload } = useFetch(() => getSeats(tripId), [tripId]);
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

    if (loading) return <PageLoader />;
    if (error) return <div className="page"><ErrorState message={error} onRetry={reload} /></div>;

    return (
        <form onSubmit={submit} className="page max-w-3xl">
            <h1 className="text-3xl font-extrabold">Choose your seats</h1>
            <p className="text-slate-600">Select up to 6 seats. Seats are held for 10 minutes after you continue.</p>
            <SeatGrid seats={seats || []} selected={selected} onToggle={toggle} />
            {selected.map((id) => (
                <PassengerForm key={id} seatNumber={seats.find((s) => s.id === id)?.seat_number} value={people[id] || {}}
                    onChange={(value) => setPeople((all) => ({ ...all, [id]: value }))} />
            ))}
            {message && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">{message}</p>}
            <button className="btn" disabled={!selected.length || saving}>{saving ? "Holding seats..." : user ? "Continue to payment" : "Sign in to continue"}</button>
        </form>
    );
}
