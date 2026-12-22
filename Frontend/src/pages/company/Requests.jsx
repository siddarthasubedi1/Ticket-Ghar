import { useState } from "react";
import { api, rows, mediaUrl } from "../../services/api";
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

function Photos({ type, title }) {
    const list = useFetch(async () => rows(await api.get(`/company/${type}/`, { auth: true })), [type]);
    const [id, setId] = useState("");
    const [msg, setMsg] = useState("");
    const photos = useFetch(async () => (id ? api.get(`/company/${type}/${id}/photos/`, { auth: true }) : []), [type, id]);
    const upload = async (e) => {
        const body = new FormData();
        body.append("image", e.target.files[0]);
        try { await api.post(`/company/${type}/${id}/photos/`, body, { auth: true, form: true }); setMsg("Photo added."); photos.reload(); }
        catch (err) { setMsg(err.message); }
        e.target.value = "";
    };
    return (
        <div className="card space-y-2">
            <h2 className="text-lg font-extrabold">{title}</h2>
            <select className="field" value={id} onChange={(e) => setId(e.target.value)}><option value="">Select...</option>{rows(list.data).map((p) => <option key={p.id} value={p.id}>{p.name || p.title}</option>)}</select>
            {id && <input type="file" accept="image/*" onChange={upload} />}{msg && <p role="status" className="text-sm">{msg}</p>}
            <div className="flex flex-wrap gap-2">{rows(photos.data).map((p) => <img key={p.id} src={mediaUrl(p.url)} alt="" className="h-24 w-32 rounded-lg object-cover" />)}</div>
        </div>
    );
}

export default function Requests() {
    const company = useCompany();
    const res = useFetch(() => api.get("/company/requests/", { auth: true }), []);
    return (
        <>
            <h1 className="text-2xl font-extrabold">Requests</h1>
            {canWrite(company) && (KINDS[company.provider_type] || []).map((k) => <RequestForm key={k} kind={k} onSent={res.reload} />)}
            {canWrite(company) && (KINDS[company.provider_type] || []).includes("SLOT") && <Photos type="activities" title="Activity photos" />}
            {canWrite(company) && (KINDS[company.provider_type] || []).includes("DEPARTURE") && <Photos type="packages" title="Package photos" />}
            <ul className="card space-y-2 text-sm">{rows(res.data).map((r) => <li key={r.id}><b>{r.kind}</b> · {r.status} · {Object.values(r.data).join(", ")}</li>)}{!rows(res.data).length && <li>No requests yet.</li>}</ul>
        </>
    );
}
