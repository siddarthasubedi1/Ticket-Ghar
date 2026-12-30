import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin, Star } from "lucide-react";
import { money } from "../../services/api";

export default function ServiceCard({ to, image, title, subtitle, meta = [], price, priceLabel = "From", rating, ratingCount }) {
    return (
        <Link to={to} className="service-card group flex min-w-0 flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200/80 transition duration-300 hover:-translate-y-2 hover:shadow-[0_24px_55px_-28px_rgba(20,35,61,.42)] focus-visible:-translate-y-1">
            <div className="service-card__media hover-zoom relative h-52 overflow-hidden bg-gradient-to-br from-navy to-teal-800">
                {image && <img src={image} alt={title || "Travel experience"} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent opacity-70" />
                {rating ? <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-extrabold text-navy shadow-sm"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />{Number(rating).toFixed(1)}<span className="font-medium text-slate-500">({ratingCount || 0})</span></span> : null}
                <span className="absolute bottom-3 left-3 rounded-full border border-white/30 bg-slate-950/35 px-3 py-1 text-[11px] font-bold uppercase tracking-[.14em] text-white backdrop-blur-md">Explore experience</span>
                <span className="absolute bottom-3 right-3 grid h-9 w-9 translate-y-2 place-items-center rounded-full bg-white text-navy opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"><ArrowUpRight className="h-4 w-4" /></span>
            </div>
            <div className="flex flex-1 flex-col p-5">
                {subtitle && <p className="text-[11px] font-extrabold uppercase tracking-[.16em] text-orange-700">{subtitle}</p>}
                <h3 className="mt-1.5 text-lg font-extrabold leading-snug tracking-tight text-navy">{title}</h3>
                <div className="mt-3 flex flex-wrap gap-2">{meta.filter(Boolean).map((m) => <span key={m} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{m}</span>)}</div>
                <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4 mt-5">
                    <p className="text-xs text-slate-500">{priceLabel}<span className="mt-0.5 block text-xl font-extrabold tracking-tight text-navy">{money(price)}</span></p>
                    <span className="flex items-center gap-1 text-sm font-bold text-orange-700 transition group-hover:gap-2">View details <ArrowUpRight className="h-4 w-4" /></span>
                </div>
            </div>
        </Link>
    );
}
