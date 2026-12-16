import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import InputField from "./InputField";
import usePasswordStrength from "../../hooks/passwordStrength";
import registerUser from "../../services/authService";

const initialForm = {
    first_name: "",
    last_name: "",
    phone: "",
    email: "",
    password: "",
    password2: "",
    terms_condition: false,
};

export default function RegisterForm() {
    const navigate = useNavigate();
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const passwordStrength = usePasswordStrength(form.password);

    const handleChange = (e) => {
        const { name, value, checked, type } = e.target;
        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (form.password !== form.password2) {
            setError("Passwords do not match.");
            return;
        }

        if (!form.terms_condition) {
            setError("Please accept the terms and conditions.");
            return;
        }

        setLoading(true);

        try {
            const data = await registerUser(form);

            if (data.tokens?.access) sessionStorage.setItem("accessToken", data.tokens.access);
            if (data.tokens?.refresh) sessionStorage.setItem("refreshToken", data.tokens.refresh);
            window.dispatchEvent(new Event("auth-changed"));

            navigate("/", { replace: true });
        } catch (err) {
            setError(err.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
            {error && (
                <div role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            <InputField
                label="First name"
                name="first_name"
                value={form.first_name}
                onChange={handleChange}
                placeholder="First name"
                autoComplete="given-name"
            />

            <InputField
                label="Last name"
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                placeholder="Last name"
                autoComplete="family-name"
            />

            <InputField
                label="Phone number"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="98XXXXXXXX"
                autoComplete="tel"
                pattern="98[0-9]{8}"
                title="Enter a 10-digit number starting with 98"
            />

            <InputField
                label="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
            />

            <InputField
                label="Password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Create a password"
                autoComplete="new-password"
            />

            {form.password && (
                <div className="rounded-2xl bg-white/40 p-3 text-xs text-[#49638d]">
                    <div className="mb-2 flex justify-between">
                        <span>Password strength</span>
                        <strong>{passwordStrength.label}</strong>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#c1d2ef]">
                        <div
                            className="h-full rounded-full bg-[#2563eb] transition-all"
                            style={{ width: `${passwordStrength.score * 20}%` }}
                        />
                    </div>

                    <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                        {passwordStrength.checks.map((check) => (
                            <li key={check.label}>
                                {check.passed ? "✓" : "○"} {check.label}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <InputField
                label="Confirm password"
                name="password2"
                type="password"
                value={form.password2}
                onChange={handleChange}
                placeholder="Repeat password"
                autoComplete="new-password"
            />

            <label className="flex items-center gap-2 py-1 text-xs text-[#2b4069]">
                <input
                    type="checkbox"
                    name="terms_condition"
                    checked={form.terms_condition}
                    onChange={handleChange}
                    className="h-4 w-4 accent-blue-600"
                />
                <span>I agree to the Terms and Privacy Policy</span>
            </label>

            <button
                type="submit"
                disabled={loading}
                className="
          relative mt-2 flex h-14 w-full
          items-center justify-center
          rounded-full
          border border-[#80b3ff]
          bg-gradient-to-r
          from-[#2fa1ff]
          via-[#1253ed]
          to-[#4939de]
          text-lg font-semibold text-white
          shadow-[0_9px_17px_#486cef88,inset_0_2px_5px_#a0d2ff]
          transition
          hover:brightness-110
          disabled:cursor-not-allowed
          disabled:opacity-60
        "
            >
                <span>{loading ? "Creating account..." : "Create account"}</span>

                <span
                    className="
            absolute right-3 grid h-9 w-9
            place-items-center rounded-full
            bg-white/15
            shadow-[0_2px_8px_#112eb188]
          "
                >
                    <ArrowRight size={22} />
                </span>
            </button>
        </form>
    );
}