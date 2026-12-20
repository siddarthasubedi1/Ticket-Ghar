import { useCallback, useEffect, useState } from "react";

/** Runs an async loader; returns {data, loading, error, reload}. */
export default function useFetch(fetchFn, deps = []) {
    const [state, setState] = useState({ data: null, loading: true, error: null });
    const [tick, setTick] = useState(0);
    const reload = useCallback(() => setTick((t) => t + 1), []);

    useEffect(() => {
        let cancelled = false;
        setState((s) => ({ ...s, loading: true, error: null }));
        fetchFn()
            .then((data) => !cancelled && setState({ data, loading: false, error: null }))
            .catch((err) => !cancelled && setState({ data: null, loading: false, error: err.message || "Something went wrong" }));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, tick]);

    return { ...state, reload };
}
