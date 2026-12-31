import { Link } from "react-router-dom";

export default function AuthShell({ title, subtitle, children, footer }) {
    return (
        <div className="flex items-center justify-center px-4 py-10">
            <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-[2fr_3fr]">
                <div className="hidden flex-col justify-end bg-navy bg-cover bg-center p-8 text-white md:flex" style={{ backgroundImage: "linear-gradient(rgb(13 24 44 / .55), rgb(13 24 44 / .92)), url(/images/auth.jpg)" }}>
                    <h2 className="text-3xl font-extrabold">{title}</h2>
                    <p className="mt-3 text-slate-200">{subtitle || "Buses, flights, cable cars, paragliding and travel packages across Nepal."}</p>
                    <Link to="/" className="mt-6 text-sm font-bold text-orange-300 hover:underline">Back to home</Link>
                </div>
                <div className="p-6 sm:p-10">{children}{footer && <p className="mt-5 text-center text-sm text-slate-600">{footer}</p>}</div>
            </div>
        </div>
    );
}

export const Alert = ({ children, tone = "red" }) => children ? (
    <div role="alert" className={tone === "green" ? "notice-ok" : "notice-error"}>{children}</div>
) : null;
