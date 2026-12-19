import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import TicketCard from "../components/common/TicketCard";
import useFetch from "../hooks/fetch";
import { Api_Url } from "../services/apiConfig";
import { services } from "../data/services";

const getProviders = async () => {
  const res = await fetch(`${Api_Url}/providers/public/`);
  if (!res.ok) throw new Error("Could not load operators.");
  return (await res.json()).results;
};
export const field = "field";

export default function ServicePage({ kind }) {
  const { title, type, route, items } = services[kind];
  const [params, setParams] = useSearchParams();
  const [notice, setNotice] = useState("");
  const { data, error } = useFetch(getProviders);
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const results = items.filter((i) =>
    i.from.toLowerCase().includes(from.toLowerCase()) && i.to.toLowerCase().includes(to.toLowerCase()));
  const operators = (data || []).filter((p) => p.provider_type === type);
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div className="page">
      <h1 className="title">{title}</h1>
      <div className="my-6 grid gap-3 sm:grid-cols-2">
        {route && <input aria-label="From" placeholder="From" value={from} onChange={(e) => update("from", e.target.value)} className={field} />}
        <input aria-label={route ? "To" : "Place"} placeholder={route ? "To" : "Search a place"} value={to} onChange={(e) => update("to", e.target.value)} className={field} />
      </div>
      {notice && <p role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{notice}</p>}
      <div className="space-y-4">
        {results.map((item) => (
          <TicketCard key={item.to + item.time + item.operator} item={item}
            onSelect={() => setNotice("Online booking isn't open yet. Please check back soon.")} />
        ))}
        {!results.length && <p>No matches. Clear a search box to see every option.</p>}
      </div>
      <h2 className="mt-10 text-xl font-semibold tracking-tight">Registered operators</h2>
      <p className="muted mt-2">
        {error ? "Operators can't be loaded right now." : operators.map((p) => p.name).join(", ") || "No approved operators to show yet."}
      </p>
    </div>
  );
}
