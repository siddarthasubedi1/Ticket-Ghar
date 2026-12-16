// import { useState } from "react"
// import { useNavigate, Link } from "react-router-dom"
// import { loginUser } from "../../services/authService"

// const Login = () => {
//     const [email, setEmail] = useState("")
//     const [password, setPassword] = useState("")
//     const [error, setError] = useState("")
//     const [loading, setLoading] = useState(false)
//     const navigate = useNavigate()

//     const handleSubmit = async (e) => {
//         e.preventDefault()
//         setLoading(true)
//         setError("")
//         try {
//             const data = await loginUser({ email: email.trim(), password })

//             sessionStorage.setItem("accessToken", data.tokens.access)
//             sessionStorage.setItem("refreshToken", data.tokens.refresh)
//             window.dispatchEvent(new Event("auth-changed"))

//             navigate(data.user?.is_staff ? "/admin-dashboard" : "/", { replace: true })
//         } catch (err) {
//             setError(err.message)
//         } finally {
//             setLoading(false)
//         }
//     }

//     return (
//         <div className="min-h-screen bg-[#f7f3ef] flex items-center justify-center px-4">
//             <div className="w-full max-w-md bg-white rounded-2xl border border-slate-100 shadow-xl p-8 md:p-10">
//                 <h1 className="text-3xl font-extrabold text-[#102342] text-center mb-6">Login</h1>
//                 {error && <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
//                 <form onSubmit={handleSubmit} className="space-y-4">
//                     <div>
//                         <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
//                         <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" className="w-full rounded-md border border-gray-300 p-2.5 text-sm outline-none focus:border-red-500" />
//                     </div>
//                     <div>
//                         <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
//                         <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" className="w-full rounded-md border border-gray-300 p-2.5 text-sm outline-none focus:border-red-500" />
//                     </div>
//                     <button type="submit" disabled={loading} className="w-full rounded-lg bg-red-600 py-3 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-50">
//                         {loading ? "Logging in..." : "Login"}
//                     </button>
//                 </form>
//                 <p className="mt-4 text-center text-sm text-gray-500">
//                     Don't have an account? <Link to="/register" className="text-red-700 font-semibold hover:underline">Register</Link>
//                 </p>
//             </div>
//         </div>
//     )
// }

// export default Login

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../../services/authService";

export default function Login() {
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const data = await loginUser({
                email: form.email.trim(),
                password: form.password,
            });

            sessionStorage.setItem("accessToken", data.tokens.access);
            sessionStorage.setItem("refreshToken", data.tokens.refresh);
            window.dispatchEvent(new Event("auth-changed"));

            navigate(data.user?.is_staff ? "/admin-dashboard" : "/", { replace: true });
        } catch (err) {
            setError(err.message || "Login failed.");
        } finally {
            setLoading(false);
        }
    };

    const inputClass =
        "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-[#13213c] " +
        "placeholder:text-slate-400 outline-none transition " +
        "focus:border-[#13213c] focus:ring-2 focus:ring-[#13213c]/20";

    const submitDisabled = loading || !form.email || !form.password;

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#f9f6f1] px-4 py-10">
            <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl md:grid-cols-2">

                {/* Left panel */}
                <div className="hidden flex-col justify-center bg-[#13213c] p-12 text-white md:flex">
                    <h2 className="text-4xl font-extrabold leading-tight">
                        Welcome back.
                    </h2>
                    <p className="mt-5 text-lg leading-relaxed text-slate-300">
                        Buses, flights, cable cars, paragliding and travel packages, all in one ghar.
                    </p>
                </div>

                {/* Right panel */}
                <div className="p-8 md:p-12">
                    <h1 className="mb-6 text-3xl font-extrabold text-[#13213c]">
                        Sign in
                    </h1>

                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        {error && (
                            <div role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">
                                {error}
                            </div>
                        )}

                        <div>
                            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-600">
                                Email
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="you@example.com"
                                autoComplete="email"
                                required
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-600">
                                Password
                            </label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                value={form.password}
                                onChange={handleChange}
                                placeholder="Your password"
                                autoComplete="current-password"
                                required
                                className={inputClass}
                            />
                        </div>

                        {/* Add a route and handler later */}
                        <button
                            type="button"
                            className="w-fit text-sm font-semibold text-[#13213c] underline"
                        >
                            Forgot password?
                        </button>

                        <button
                            type="submit"
                            disabled={submitDisabled}
                            className="
                                mt-2 h-12 w-full rounded-xl
                                bg-[#13213c] text-sm font-semibold text-white
                                transition hover:bg-[#1c2f55]
                                disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400
                            "
                        >
                            {loading ? "Signing in..." : "Sign in"}
                        </button>

                        {/* Needs Google OAuth setup on the backend before it works */}
                        <button
                            type="button"
                            className="
                                h-12 w-full rounded-xl border-2 border-[#13213c]
                                bg-white text-sm font-semibold text-[#13213c]
                                transition hover:bg-slate-50
                            "
                        >
                            Continue with Google
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-slate-600">
                        New to Ticket Ghar?{" "}
                        <Link to="/register" className="font-semibold text-[#13213c] underline">
                            Create an account
                        </Link>
                    </p>
                </div>

            </div>
        </div>
    );
}