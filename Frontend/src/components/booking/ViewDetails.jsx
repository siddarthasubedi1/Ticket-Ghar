import { useState } from "react";
import { api, fmtDate, rows as list_ } from "../../services/api";

export default function ViewDetails({ booking }) {
    const [rows, setRows] = useState(null);
    const toggle = async () => {
        if (rows) return setRows(null);
        const { trip, time_slot, departure } = booking;
        const path = trip ? `/transport/trips/${trip.id}/` : time_slot ? `/activities/${time_slot.activity_id}/` : `/packages/${departure.package_id}/`;
        try {
            const d = await api.get(path);
            const c = list_(await api.get("/providers/public/")).find((p) => p.name === d.operator);
            const stops = (list) => list?.map((s) => `${s.name} (${fmtDate(s.at, { timeStyle: "short" })})`).join(", ");
            setRows([
                ["Operator", d.operator], ["Vehicle", d.vehicle_details && `${d.vehicle_type} ${d.vehicle_details.model_name} (${d.vehicle_details.number})`],
                ["About company", c?.description], ["Address", c?.address], ["Phone", c?.phone], ["Website", c?.website],
                ["Flight", d.flight_number], ["Arrives", d.arrival_at && fmtDate(d.arrival_at, { dateStyle: "medium", timeStyle: "short" })],
                ["Facilities", d.facilities?.map((f) => f.name || f).join(", ")], ["Boarding", stops(d.boarding_points)], ["Dropping", stops(d.dropping_points)],
                ["Location", d.location], ["Duration", d.duration_minutes && `${d.duration_minutes} minutes`], ["Days", d.days],
                ["About", d.description || d.notes],
                ["Refunds", d.cancellation_rules?.map((r) => `${r.refund_percent}% if ${r.hours_before}h before`).join(", ")],
            ].filter(([, v]) => v));
        } catch (e) { setRows([["Error", e.message]]); }
    };
    return (
        <div className="mt-3">
            <button type="button" className="font-bold text-brand-dark underline" onClick={toggle}>{rows ? "Hide details" : "View details"}</button>
            {rows && <dl className="mt-2 space-y-1 text-sm">{rows.map(([k, v]) => <div key={k}><dt className="inline font-bold">{k}: </dt><dd className="inline">{v}</dd></div>)}</dl>}
        </div>
    );
}
