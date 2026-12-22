import { useState } from "react";
import { createPortal } from "react-dom";
import { api, fmtDate, mediaUrl, rows as list_ } from "../../services/api";

export default function ViewDetails({ booking }) {
    const [info, setInfo] = useState(null);
    const [main, setMain] = useState(0);
    const toggle = async () => {
        setMain(0);
        const { trip, time_slot, departure } = booking;
        const path = trip ? `/transport/trips/${trip.id}/` : time_slot ? `/activities/${time_slot.activity_id}/` : `/packages/${departure.package_id}/`;
        try {
            const d = await api.get(path);
            const c = list_(await api.get("/providers/public/")).find((p) => p.name === d.operator);
            const photos = [...(d.vehicle_details?.images || d.images || []).map((i) => i.image), d.cover, d.image, d.operator_details?.cover_image].filter(Boolean);
            setInfo({
                title: d.name || d.title || `${d.origin} to ${d.destination}`, operator: d.operator, logo: c?.logo, about: c?.description, text: d.description || d.notes,
                photos: [...new Set(photos.map(mediaUrl))],
                facts: [["Vehicle", d.vehicle_details && `${d.vehicle_type} ${d.vehicle_details.model_name} · ${d.vehicle_details.number}`], ["Flight", d.flight_number],
                    ["Departs", d.departure_at && fmtDate(d.departure_at, { dateStyle: "medium", timeStyle: "short" })], ["Arrives", d.arrival_at && fmtDate(d.arrival_at, { dateStyle: "medium", timeStyle: "short" })],
                    ["Facilities", d.facilities?.map((f) => f.name || f).join(", ")], ["Location", d.location], ["Duration", d.duration_minutes && `${d.duration_minutes} minutes`], ["Days", d.days],
                    ["Refunds", d.cancellation_rules?.map((r) => `${r.refund_percent}% if ${r.hours_before}h before`).join(", ")]].filter(([, v]) => v),
                stops: [...(d.boarding_points || []).map((p) => ["Board", p]), ...(d.dropping_points || []).map((p) => ["Drop", p])],
                contact: [c?.address, c?.phone, c?.website].filter(Boolean),
            });
        } catch (e) { setInfo({ title: "Could not load details", text: e.message, photos: [], facts: [], stops: [], contact: [] }); }
    };
    const heading = "mb-2 border-b border-amber-700/30 pb-1 font-serif text-lg text-slate-900";
    return (
        <div className="mt-3">
            <button type="button" className="font-bold text-brand-dark underline" onClick={toggle}>View details</button>
            {info && createPortal(
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3" onClick={() => setInfo(null)} onKeyDown={(e) => e.key === "Escape" && setInfo(null)}>
                    <div role="dialog" aria-modal="true" aria-label={info.title} onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border-4 border-double border-amber-700/50 bg-[#fbf7ee] text-slate-700 shadow-2xl">
                        {info.photos[main] && <img src={info.photos[main]} alt={info.title} className="h-64 w-full object-cover" />}
                        {info.photos.length > 1 && <div className="flex gap-2 overflow-x-auto p-3">{info.photos.map((p, n) => <button type="button" key={p} aria-label={`Photo ${n + 1}`} onClick={() => setMain(n)} className={`shrink-0 rounded-lg border-2 ${n === main ? "border-amber-700" : "border-transparent"}`}><img src={p} alt="" className="h-14 w-20 rounded-md object-cover" /></button>)}</div>}
                        <div className="space-y-5 p-5">
                            <header className="text-center">
                                {info.logo && <img src={mediaUrl(info.logo)} alt="" className="mx-auto mb-2 h-16 w-16 rounded-full border border-amber-700/40 bg-white object-contain" />}
                                <p className="text-xs uppercase tracking-[0.25em] text-amber-800">{info.operator}</p>
                                <h2 className="font-serif text-3xl text-slate-900">{info.title}</h2>
                            </header>
                            {info.text && <p className="text-center font-serif italic">{info.text}</p>}
                            <dl className="grid gap-3 sm:grid-cols-2">{info.facts.map(([k, v]) => <div key={k}><dt className="text-xs uppercase tracking-widest text-amber-800">{k}</dt><dd>{v}</dd></div>)}</dl>
                            {info.stops.length > 0 && <section><h3 className={heading}>Journey stops</h3><ol className="border-l-2 border-amber-700/40 pl-4">{info.stops.map(([k, p]) => <li key={k + p.name + p.at} className="py-1"><b>{k}</b> · {p.name} · {fmtDate(p.at, { timeStyle: "short" })}</li>)}</ol></section>}
                            {(info.about || info.contact.length > 0) && <section><h3 className={heading}>About the company</h3><p>{info.about}</p><p className="mt-2 text-sm">{info.contact.join(" · ")}</p></section>}
                            <button type="button" autoFocus className="btn w-full" onClick={() => setInfo(null)}>Close</button>
                        </div>
                    </div>
                </div>, document.body)}
        </div>
    );
}
