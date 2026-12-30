import { Link } from "react-router-dom";

export default function AuthShell({ title, subtitle, children, footer }) {
    return (
        <div className="auth-wrap flex items-center justify-center bg-soft px-4 py-10">
            <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl md:grid-cols-2">
                <div className="auth-art hidden flex-col justify-center bg-navy p-12 text-white md:flex">
                    <Link to="/" className="mb-8 text-lg font-extrabold text-brand">Ticket Ghar</Link>
                    <h2 className="text-4xl font-extrabold leading-tight">{title}</h2>
                    <p className="mt-5 text-lg leading-relaxed text-slate-300">{subtitle || "Buses, flights, cable cars, paragliding and travel packages, all in one ghar."}</p>
                </div>
                <div className="p-8 md:p-12">{children}{footer && <p className="mt-5 text-center text-sm text-slate-600">{footer}</p>}</div>
            </div>
        </div>
    );
}

export const Alert = ({ children, tone = "red" }) => children ? (
    <div role="alert" className={`rounded-xl px-4 py-3 text-sm ${tone === "green" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`}>{children}</div>
) : null;
