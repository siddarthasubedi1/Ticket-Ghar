import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";

const IMAGES = { bus: "bus", flight: "flight", cable: "cablecar", air: "adventure", trip: "package" };

/** Page header: one photo, a navy wash for contrast, title and an optional search panel. */
export function PageHero({ theme, title, intro, children }) {
    return (
        <header className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="bg-navy bg-cover bg-center px-5 py-10 text-white sm:px-8 sm:py-14"
                style={{ backgroundImage: `linear-gradient(90deg, rgb(13 24 44 / .9), rgb(13 24 44 / .4)), url(/images/${IMAGES[theme] || "package"}.jpg)` }}>
                <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
                <p className="mt-2 max-w-xl text-slate-200">{intro}</p>
            </div>
            {children && <div className="p-4 sm:p-6">{children}</div>}
        </header>
    );
}

export function SortChips({ options, value, onChange }) {
    return (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Sort results">
            {options.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className="chip">{label}</button>
            ))}
        </div>
    );
}

export function useSort(items, sorters) {
    const [sort, setSort] = useState("default");
    const list = [...(items || [])];
    if (sorters[sort]) list.sort(sorters[sort]);
    return [list, sort, setSort];
}

export function Routes({ base, routes }) {
    return (
        <section>
            <h2 className="section-title">Popular routes</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {routes.map(([from, to]) => (
                    <Link key={from + to} to={`${base}?${new URLSearchParams({ from, to })}`} className="card card-link py-4 font-bold">
                        {from} to {to}
                    </Link>
                ))}
            </div>
        </section>
    );
}

export function Faq({ items }) {
    return (
        <section>
            <h2 className="section-title">Before you book</h2>
            <div className="card mt-4 divide-y divide-line py-0">
                {items.map(([q, a]) => (
                    <details key={q} className="group py-4">
                        <summary className="flex list-none items-center justify-between gap-3 font-bold">{q}<ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
                        <p className="mt-2 text-sm text-slate-600">{a}</p>
                    </details>
                ))}
            </div>
        </section>
    );
}

export const PAY_FAQ = ["How do I pay?", "Pay online with eSewa or Khalti, or choose cash and pay the operator later. Online bookings confirm once the payment is verified."];
export const TICKET_FAQ = ["Where is my ticket?", "Your QR ticket is under My bookings once the booking is confirmed."];
