import { Link } from "react-router-dom";
import { ImageOff, Star } from "lucide-react";
import { mediaUrl, money } from "../../services/api";

export default function ServiceCard({ to, image, title, subtitle, meta = [], price, rating, ratingCount, note }) {
    return (
        <Link to={to} className="card card-link group flex h-full min-w-0 flex-col overflow-hidden p-0">
            <div className="hover-zoom relative aspect-[4/3] overflow-hidden bg-slate-100">
                {image ? <img src={mediaUrl(image)} alt="" loading="lazy" className="h-full w-full object-cover" />
                    : <span className="flex h-full items-center justify-center text-slate-400"><ImageOff className="h-8 w-8" aria-hidden="true" /></span>}
                {rating ? <span className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-extrabold text-navy"><Star className="h-3.5 w-3.5 fill-brand text-brand" aria-hidden="true" />{Number(rating).toFixed(1)}<span className="font-medium text-slate-500">({ratingCount || 0})</span></span> : null}
            </div>
            <div className="flex flex-1 flex-col p-4">
                <h3 className="text-lg font-extrabold">{title}</h3>
                {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
                <div className="mt-3 flex flex-wrap gap-1.5">{meta.filter(Boolean).map((m) => <span key={m} className="tag">{m}</span>)}</div>
                <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                    {note ? <span className="text-sm font-semibold text-slate-600">{note}</span> : <span />}
                    <p className="text-right text-xs text-slate-500">From<span className="block text-xl font-extrabold text-navy">{money(price)}</span></p>
                </div>
            </div>
        </Link>
    );
}
