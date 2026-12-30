import { Link } from "react-router-dom";
import RegisterForm from "../../components/register/RegisterForm"; // adjust to where RegisterForm.jsx lives



export default function Register() {
    return (
        <div className="auth-wrap flex min-h-screen items-center justify-center bg-[#f9f6f1] px-4 py-10">
            <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl md:grid-cols-2">

                {/* Left panel */}
                <div className="hidden flex-col justify-center bg-[#13213c] p-12 text-white md:flex">
                    <h2 className="text-4xl font-extrabold leading-tight">
                        Create your account.
                    </h2>
                    <p className="mt-5 text-lg leading-relaxed text-slate-300">
                        Buses, flights, cable cars, paragliding and travel packages, all in one ghar.
                    </p>
                </div>

                {/* Right panel */}
                <div className="p-8 md:p-12">
                    <h1 className="mb-6 text-3xl font-extrabold text-[#13213c]">
                        Register
                    </h1>

                    <RegisterForm />

                    <p className="mt-5 text-center text-sm text-slate-600">
                        Already registered?{" "}
                        <Link to="/login" className="font-semibold text-[#13213c] underline">
                            Sign in
                        </Link>
                    </p>
                </div>

            </div>
        </div>
    );
}