import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Input from "../ui/Input";
import Button from "../ui/Button";

export default function SearchForm({ initial = {} }) {
    const navigate = useNavigate();
    const [form, setForm] = useState({ from: "", to: "", date: "", ...initial });

    const submit = (e) => {
        e.preventDefault();
        const filled = Object.entries(form).filter(([, value]) => value);
        navigate(`/buses?${new URLSearchParams(filled)}`);
    };

    return (
        <form onSubmit={submit} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
            {["from", "to", "date"].map((key) => (
                <Input key={key} label={key} type={key === "date" ? "date" : "text"} value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            ))}
            <Button>Search buses</Button>
        </form>
    );
}