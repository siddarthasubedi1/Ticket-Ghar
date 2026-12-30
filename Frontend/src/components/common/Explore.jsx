import { useState } from "react";
import { Link } from "react-router-dom";
import { Bus, Plane, TramFront, Wind, Map as MapIcon, ChevronDown } from "lucide-react";

const THEMES = {
    bus: [Bus, "from-[#14233d] to-[#7c2d12]"],
    flight: [Plane, "from-[#0c2a5b] to-[#0284c7]"],
    cable: [TramFront, "from-[#052e2b] to-[#0f766e]"],
    air: [Wind, "from-[#1e1b4b] to-[#6d28d9]"],
    trip: [MapIcon, "from-[#14233d] to-[#166534]"],
};

export function PageHero({ theme, title, intro, children }) {
    const [Icon, colors] = THEMES[theme];
    return (
        <header className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${colors} p-6 text-white sm:p-10`}>
            <div className={`hero-mover hero-${theme}`} aria-hidden="true"><Icon className="h-10 w-10" /></div>
            <h1 className="max-w-2xl text-3xl font-extrabold sm:text-5xl">{title}</h1>
            <p className="mt-3 max-w-xl text-white/80">{intro}</p>
            {children && <div className="mt-6 rounded-2xl bg-white p-4 text-navy shadow-xl">{children}</div>}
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
            <h2 className="text-2xl font-extrabold">Popular routes</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {routes.map(([from, to]) => (
                    <Link key={from + to} to={`${base}?${new URLSearchParams({ from, to })}`} className="lift rounded-2xl bg-white p-4 font-bold ring-1 ring-slate-200">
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
            <h2 className="text-2xl font-extrabold">Before you book</h2>
            <div className="mt-4 divide-y divide-slate-200 rounded-2xl bg-white px-5 ring-1 ring-slate-200">
                {items.map(([q, a]) => (
                    <details key={q} className="faq group py-4">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold">{q}<ChevronDown className="h-4 w-4 shrink-0 transition group-open:rotate-180" aria-hidden="true" /></summary>
                        <p className="mt-2 text-sm text-slate-600">{a}</p>
                    </details>
                ))}
            </div>
        </section>
    );
}

export const PAY_FAQ = ["How do I pay?", "Pay with eSewa or Khalti. Your booking is confirmed once the payment is verified."];
export const TICKET_FAQ = ["Where is my ticket?", "Your QR ticket appears in your account after payment."];
