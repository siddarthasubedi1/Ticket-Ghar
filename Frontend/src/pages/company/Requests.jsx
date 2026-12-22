import { useState } from "react";
import { api, rows } from "../../services/api";
import useFetch from "../../hooks/fetch";
import { canWrite, useCompany } from "../../components/company/hooks";

const price = ["price", "Price", "number"];
const FORMS = {
    ACTIVITY: ["New activity", [["name", "Name"], ["location", "Location"], price, ["duration_minutes", "Duration (minutes)", "number"], ["description", "Description"]]],
    SLOT: ["New time slot", [["starts_at", "Starts at", "datetime-local"], ["capacity", "Capacity", "number"]], "/company/activities/"],
    PACKAGE: ["New package", [["title", "Title"], ["days", "Days", "number"], price, ["description", "Description"]]],
    DEPARTURE: ["New departure", [["start_date", "Start date", "date"], ["capacity", "Capacity", "number"]], "/company/packages/"],
};
const KINDS = { CABLE_CAR: ["ACTIVITY", "SLOT"], PARAGLIDING: ["ACTIVITY", "SLOT"], ADVENTURE: Object.keys(FORMS), TRAVEL_AGENCY: ["PACKAGE", "DEPARTURE"] };

function RequestForm({ kind, onSent }) {
    const [title, fields, parents] = FORMS[kind];
    const list = useFetch(async () => (parents ? rows(await api.get(parents, { auth: true })) : []), [kind]);
    const [data, setData] = useState({});
    const [msg, setMsg] = useState("");
    const set = (k) => (e) => setData({ ...data, [k]: e.target.value });
    const send = async (e) => {
        e.preventDefault();
        try { await api.post("/company/requests/", { kind, data }, { auth: true }); setData({}); setMsg("Sent to the admin."); onSent(); }
        catch (err) { setMsg(err.message); }
    };
    return (
        <form onSubmit={send} className="card space-y-2">
            <h2 className="text-lg font-extrabold">{title}</h2>
            {parents && <select className="field" required value={data.parent || ""} onChange={set("parent")}><option value="">Select...</option>{rows(list.data).map((p) => <option key={p.id} value={p.id}>{p.name || p.title}</option>)}</select>}
            {fields.map(([k, label, type = "text"]) => <label key={k} className="label block">{label}<input className="field mt-1" type={type} required value={data[k] || ""} onChange={set(k)} /></label>)}
            <button className="btn btn-sm">Send request</button>{msg && <p role="status" className="text-sm">{msg}</p>}
        </form>
    );
}

export default function Requests() {
    const company = useCompany();
    const res = useFetch(() => api.get("/company/requests/", { auth: true }), []);
    return (
        <>
            <h1 className="text-2xl font-extrabold">Requests</h1>
            {canWrite(company) && (KINDS[company.provider_type] || []).map((k) => <RequestForm key={k} kind={k} onSent={res.reload} />)}
            <ul className="card space-y-2 text-sm">{rows(res.data).map((r) => <li key={r.id}><b>{r.kind}</b> · {r.status} · {Object.values(r.data).join(", ")}</li>)}{!rows(res.data).length && <li>No requests yet.</li>}</ul>
        </>
    );
}
