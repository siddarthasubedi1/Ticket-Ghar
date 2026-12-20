import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { holdCapacity } from "../../services/busService";
import { fmtDate, money } from "../../services/api";

const blank = () => ({ name: "", age: "", gender: "M", weight_kg: "" });

/** Capacity-based booking (no numbered seats) for activity time slots and package departures. */
export default function CapacityBooking({ options, kind, unitPrice, needsWeight }) {
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [optionId, setOptionId] = useState("");
    const [people, setPeople] = useState([blank()]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const chosen = options.find((o) => String(o.id) === optionId);
    const left = chosen?.seats_left ?? 0;

    const setPerson = (i, k, v) => setPeople((p) => p.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
    const submit = async (e) => {
        e.preventDefault();
        if (!user) return navigate("/login", { state: { from: location.pathname } });
        setBusy(true); setError("");
        try {
            const passengers = people.map((p) => ({ name: p.name, age: Number(p.age), gender: p.gender, ...(p.weight_kg ? { weight_kg: Number(p.weight_kg) } : {}) }));
            const res = await holdCapacity({ [kind === "slot" ? "time_slot_id" : "departure_id"]: Number(optionId), passengers });
            navigate(`/checkout/${res.code}`);
        } catch (err) { setError(err.message); } finally { setBusy(false); }
    };

    if (!options.length) return <p className="card text-slate-600">No upcoming dates are open for booking right now.</p>;
    return (
        <form onSubmit={submit} className="card space-y-4">
            <h2 className="text-xl font-extrabold">Book this {kind === "slot" ? "activity" : "package"}</h2>
            <label className="label">Choose a date
                <select className="field mt-1" required value={optionId} onChange={(e) => { setOptionId(e.target.value); setPeople([blank()]); }}>
                    <option value="">Select...</option>
                    {options.map((o) => <option key={o.id} value={o.id} disabled={!o.seats_left}>
                        {kind === "slot" ? fmtDate(o.starts_at, { dateStyle: "medium", timeStyle: "short" }) : fmtDate(o.start_date, { dateStyle: "long" })} · {o.seats_left ? `${o.seats_left} left` : "Sold out"}
                    </option>)}
                </select>
            </label>
            {chosen && people.map((p, i) => (
                <fieldset key={i} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-4">
                    <legend className="px-1 text-sm font-bold">Traveller {i + 1}</legend>
                    <label className="label sm:col-span-2">Full name<input className="field mt-1" required value={p.name} onChange={(e) => setPerson(i, "name", e.target.value)} /></label>
                    <label className="label">Age<input className="field mt-1" type="number" min="1" max="120" required value={p.age} onChange={(e) => setPerson(i, "age", e.target.value)} /></label>
                    <label className="label">Gender<select className="field mt-1" value={p.gender} onChange={(e) => setPerson(i, "gender", e.target.value)}><option value="M">Male</option><option value="F">Female</option><option value="O">Other</option></select></label>
                    {needsWeight && <label className="label">Weight (kg)<input className="field mt-1" type="number" min="10" max="300" required value={p.weight_kg} onChange={(e) => setPerson(i, "weight_kg", e.target.value)} /></label>}
                </fieldset>
            ))}
            {chosen && (
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" className="btn-outline btn-sm" disabled={people.length >= Math.min(left, 20)} onClick={() => setPeople([...people, blank()])}>+ Add traveller</button>
                    {people.length > 1 && <button type="button" className="btn-outline btn-sm" onClick={() => setPeople(people.slice(0, -1))}>Remove last</button>}
                    <p className="ml-auto text-lg font-extrabold">{money(unitPrice * people.length)}</p>
                </div>
            )}
            {error && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">{error}</p>}
            <button className="btn w-full" disabled={!chosen || busy}>{busy ? "Reserving..." : user ? "Reserve and continue to payment" : "Sign in to book"}</button>
        </form>
    );
}
