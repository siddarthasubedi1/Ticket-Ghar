import { useState } from "react";
import { useParams } from "react-router-dom";
import SeatGrid from "../components/seats/SeatGrid";
import PassengerForm from "../components/seats/PassengerForm";
import Button from "../components/ui/Button";
import useFetch from "../hooks/fetch";
import { getSeats, holdSeats } from "../services/busService";

export default function SeatSelection() {
    const { tripId } = useParams();
    const { data: seats, loading, error } = useFetch(() => getSeats(tripId), [tripId]);
    const [selected, setSelected] = useState([]);
    const [people, setPeople] = useState({});
    const [message, setMessage] = useState("");
    const [booking, setBooking] = useState(null);
    const [saving, setSaving] = useState(false);

    const toggle = (id) =>
        setSelected((ids) =>
            ids.includes(id) ? ids.filter((x) => x !== id) : ids.length < 6 ? [...ids, id] : ids);

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage("");
        try {
            setBooking(await holdSeats({
                trip_id: Number(tripId),
                passengers: selected.map((id) => ({ ...people[id], trip_seat_id: id })),
            }));
        } catch (err) {
            setMessage(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <p className="page">Loading seats...</p>;
    if (error) return <p className="page text-red-700">{error}</p>;
    if (booking)
        return (
            <p role="status" className="page card text-lg">
                Seats held. Booking {booking.code}, total Rs. {booking.total_amount}. The hold ends at{" "}
                {new Date(booking.expires_at).toLocaleTimeString()}.
            </p>
        );

    return (
        <form onSubmit={submit} className="page max-w-3xl">
            <h1 className="text-3xl font-extrabold">Choose your seats</h1>
            <SeatGrid seats={seats || []} selected={selected} onToggle={toggle} />
            {selected.map((id) => (
                <PassengerForm key={id} seatNumber={seats.find((s) => s.id === id)?.seat_number}
                    value={people[id] || {}}
                    onChange={(value) => setPeople((all) => ({ ...all, [id]: value }))} />
            ))}
            {message && <p role="alert" className="text-red-700">{message}</p>}
            <Button disabled={!selected.length || saving}>
                {saving ? "Holding seats..." : "Hold seats"}
            </Button>
        </form>
    );
}