import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/** Labelled input shared by sign-in, registration and password pages. */
export default function InputField({ label, name, type = "text", hint, required = true, ...props }) {
    const [visible, setVisible] = useState(false);
    const isPassword = type === "password";

    return (
        <div>
            <label htmlFor={name} className="label">{label}{!required && <span className="font-normal text-slate-500"> (optional)</span>}</label>
            <div className="relative mt-1">
                <input id={name} name={name} type={isPassword && visible ? "text" : type} required={required} className={`field ${isPassword ? "pr-11" : ""}`} aria-describedby={hint ? `${name}-hint` : undefined} {...props} />
                {isPassword && (
                    <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 hover:text-navy">
                        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                )}
            </div>
            {hint && <p id={`${name}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
    );
}
