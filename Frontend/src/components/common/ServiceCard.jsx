import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { money } from "../../services/api";

export default function ServiceCard({ to, image, title, subtitle, meta = [], price, priceLabel = "From", rating, ratingCount }) {
    return (
        <Link to={to} className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
            <div className="hover-zoom relative h-44 overflow-hidden bg-gradient-to-br from-navy to-slate-600">
                {image && <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />}
                {rating ? <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-xs font-bold"><Star className="h-3 w-3 fill-brand text-brand" aria-hidden="true" />{Number(rating).toFixed(1)}<span className="font-normal text-slate-500">({ratingCount})</span></span> : null}
            </div>
            <div className="flex flex-1 flex-col p-4">
                {subtitle && <p className="text-xs font-bold uppercase tracking-wide text-brand-dark">{subtitle}</p>}
                <h3 className="mt-1 text-lg font-extrabold leading-snug">{title}</h3>
                <div className="mt-2 flex flex-wrap gap-2">{meta.filter(Boolean).map((m) => <span key={m} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{m}</span>)}</div>
                <p className="mt-auto pt-4 text-sm text-slate-500">{priceLabel} <span className="text-xl font-extrabold text-navy">{money(price)}</span></p>
            </div>
        </Link>
    );
}
