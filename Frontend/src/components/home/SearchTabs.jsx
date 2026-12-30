import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bus, Mountain, Plane, TramFront } from "lucide-react";
import { qs } from "../../services/api";

const TABS = [
    { id: "buses", label: "Buses", icon: Bus, path: "/buses", route: true },
    { id: "flights", label: "Flights", icon: Plane, path: "/flights", route: true },
    { id: "cable", label: "Cable cars", icon: TramFront, path: "/cable-car" },
    { id: "activities", label: "Activities", icon: Mountain, path: "/paragliding" },
];

export default function SearchTabs({ only, initial = {} }) {
    const navigate = useNavigate();
    const tabs = only ? TABS.filter((t) => t.id === only) : TABS;
    const [tab, setTab] = useState(tabs[0].id);
    const [form, setForm] = useState({ from: "", to: "", date: "", ...initial });
    const current = tabs.find((t) => t.id === tab);
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const submit = (e) => {
        e.preventDefault();
        navigate(current.route ? `${current.path}?${qs(form)}` : current.path);
    };

    return (
        <div>
            {tabs.length > 1 && (
                <div role="tablist" aria-label="Choose a service" className="mb-5 flex gap-1 overflow-x-auto rounded-2xl bg-slate-100/90 p-1.5">
                    {tabs.map(({ id, label, icon: Icon }) => (
                        <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)}
                            className={`flex min-w-fit flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold transition duration-200 ${tab === id ? "bg-white text-navy shadow-sm ring-1 ring-slate-200/80" : "text-slate-500 hover:bg-white/60 hover:text-navy"}`}>
                            <Icon className="h-4 w-4" aria-hidden="true" />{label}
                        </button>
                    ))}
                </div>
            )}
            <form onSubmit={submit} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
                {current.route ? (
                    <>
                        <label className="label">From<input className="field mt-1" placeholder="e.g. Kathmandu" value={form.from} onChange={set("from")} /></label>
                        <label className="label">To<input className="field mt-1" placeholder="e.g. Pokhara" value={form.to} onChange={set("to")} /></label>
                        <label className="label">Date<input className="field mt-1" type="date" value={form.date} min={new Date().toISOString().slice(0, 10)} onChange={set("date")} /></label>
                    </>
                ) : (
                    <p className="text-slate-600 sm:col-span-2 lg:col-span-3">Browse available {current.label.toLowerCase()} and pick a date and time on the next page.</p>
                )}
                {current.route && (
                    <div className="order-last flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
                        <button type="button" className="chip" onClick={() => setForm({ ...form, from: form.to, to: form.from })}>⇅ Swap cities</button>
                        {[["Today", 0], ["Tomorrow", 1]].map(([label, days]) => {
                            const d = new Date();
                            d.setDate(d.getDate() + days);
                            const value = d.toLocaleDateString("en-CA");
                            return <button key={label} type="button" className="chip" aria-pressed={form.date === value} onClick={() => setForm({ ...form, date: value })}>{label}</button>;
                        })}
                    </div>
                )}
                <button className="btn">{current.route ? `Search ${current.label.toLowerCase()}` : `Browse ${current.label.toLowerCase()}`}</button>
            </form>
        </div>
    );
}
