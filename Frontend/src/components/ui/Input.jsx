export default function Input({ label, ...props }) {
    return (
        <label className="block text-sm font-semibold capitalize text-slate-700">
            {label}
            <input {...props} className="field mt-1" />
        </label>
    );
}
