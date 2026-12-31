import { useState } from "react";
import { useNavigate } from "react-router-dom";
import InputField from "./InputField";
import usePasswordStrength from "../../hooks/passwordStrength";
import registerUser from "../../services/authService";

const initialForm = { first_name: "", last_name: "", phone: "", email: "", password: "", password2: "", terms_condition: false };

export default function RegisterForm() {
    const navigate = useNavigate();
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const strength = usePasswordStrength(form.password);

    const change = (e) => {
        const { name, value, checked, type } = e.target;
        setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    };

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (form.password !== form.password2) return setError("Passwords do not match.");
        setLoading(true);
        try {
            await registerUser(form); // stores the tokens and announces the change
            navigate("/", { replace: true });
        } catch (err) {
            setError(err.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    const input = (name, label, extra) => <InputField name={name} label={label} value={form[name]} onChange={change} {...extra} />;

    return (
        <form onSubmit={submit} className="flex w-full flex-col gap-3">
            {error && <div role="alert" className="notice-error">{error}</div>}
            <div className="grid gap-3 sm:grid-cols-2">
                {input("first_name", "First name", { autoComplete: "given-name" })}
                {input("last_name", "Last name", { autoComplete: "family-name" })}
            </div>
            {input("email", "Email", { type: "email", autoComplete: "email" })}
            {input("phone", "Mobile number", { type: "tel", required: false, autoComplete: "tel", pattern: "9[78][0-9]{8}", title: "10 digits starting with 97 or 98", placeholder: "98XXXXXXXX" })}
            {input("password", "Password", { type: "password", autoComplete: "new-password", minLength: 8, hint: "At least 8 characters. Avoid common or all-number passwords." })}
            {form.password && (
                <div className="text-xs text-slate-600" role="status">
                    <p>Password strength: <strong>{strength.label}</strong></p>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-navy" style={{ width: `${strength.score * 20}%` }} /></div>
                </div>
            )}
            {input("password2", "Confirm password", { type: "password", autoComplete: "new-password" })}
            <label className="flex items-center gap-2 py-1 text-sm">
                <input type="checkbox" name="terms_condition" required checked={form.terms_condition} onChange={change} className="h-4 w-4 accent-navy" />
                I agree to the Terms and Privacy Policy
            </label>
            <button type="submit" disabled={loading} className="btn w-full">{loading ? "Creating account..." : "Create account"}</button>
        </form>
    );
}
