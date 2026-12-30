import { useState } from "react";
import { Link } from "react-router-dom";
import { Bus, Plane, TramFront, Wind, Map as MapIcon, ChevronDown } from "lucide-react";

const THEMES = {
    bus: [Bus, "from-[#101f38] via-[#173d5b] to-[#b45309]", "/images/bus.jpg", "Across Nepal, comfortably"],
    flight: [Plane, "from-[#09264c] via-[#075985] to-[#38bdf8]", "/images/flight.jpg", "Your next destination is closer"],
    cable: [TramFront, "from-[#073b36] via-[#0f766e] to-[#84a98c]", "/images/cablecar.jpg", "Rise above the ordinary"],
    air: [Wind, "from-[#31205b] via-[#6d28d9] to-[#c084fc]", "/images/adventure.jpg", "Find your next thrill"],
    trip: [MapIcon, "from-[#14233d] via-[#14532d] to-[#84a98c]", "/images/package.jpg", "Discover more of Nepal"],
};

export function PageHero({ theme, title, intro, children }) {
    const [Icon, colors, image, eyebrow] = THEMES[theme] || THEMES.trip;
    return (
        <header className={`service-hero service-hero--${theme} relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br ${colors} p-6 text-white shadow-[0_25px_65px_-35px_rgba(15,23,42,.75)] sm:p-10 lg:p-12`} style={{ "--hero-image": `url(${image})` }}>
            <div className="absolute inset-0 -z-10 bg-cover bg-center opacity-35 mix-blend-screen" style={{ backgroundImage: `url(${image})` }} />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/75 via-slate-950/40 to-slate-950/10" />
            <div className="pointer-events-none absolute -right-10 -top-16 -z-10 h-72 w-72 rounded-full border border-white/15" />
            <div className="pointer-events-none absolute -right-2 -top-8 -z-10 h-52 w-52 rounded-full border border-white/10" />
            <div className="relative max-w-3xl">
                <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[.2em] text-white/90 backdrop-blur-md"><Icon className="h-3.5 w-3.5" />{eyebrow}</p>
                <h1 className="max-w-2xl text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">{title}</h1>
                <p className="mt-4 max-w-xl text-sm leading-7 text-white/80 sm:text-base">{intro}</p>
            </div>
            {children && <div className="relative mt-8 rounded-3xl border border-white/60 bg-white p-4 text-navy shadow-[0_25px_60px_-25px_rgba(0,0,0,.45)] sm:p-6">{children}</div>}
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
