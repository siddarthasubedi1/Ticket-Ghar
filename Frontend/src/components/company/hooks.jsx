import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { api, qs } from "../../services/api";
import useFetch from "../../hooks/fetch";

export const useCompany = () => useOutletContext();
export const canWrite = (c) => ["OWNER", "MANAGER"].includes(c.role);

/** Paginated list from a /company/ endpoint with filters; resets to page 1 when filters change. */
export function usePaged(path, filters = {}) {
    const [page, setPage] = useState(1);
    const key = JSON.stringify(filters);
    const res = useFetch(() => api.get(`${path}?${qs({ ...filters, page })}`, { auth: true }), [path, key, page]);
    return { ...res, page, setPage: (p) => setPage(p), rowsOf: res.data?.results || [], count: res.data?.count || 0 };
}

export function DateRange({ value, onChange }) {
    return (
        <>
            <label className="label">From<input type="date" className="field mt-1 h-10" value={value.date_from || ""} onChange={(e) => onChange({ ...value, date_from: e.target.value })} /></label>
            <label className="label">To<input type="date" className="field mt-1 h-10" value={value.date_to || ""} onChange={(e) => onChange({ ...value, date_to: e.target.value })} /></label>
        </>
    );
}

export const Table = ({ head, children, empty }) => (
    <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-bold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">{children}</tbody>
        </table>
        {empty}
    </div>
);
