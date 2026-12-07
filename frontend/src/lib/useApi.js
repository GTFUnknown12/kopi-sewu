import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";

/** Ambil data GET. path=null -> tidak memanggil. Data lama tetap tampil saat memuat ulang (loading=true). */
export function useApi(path) {
  const [state, setState] = useState({
    data: null,
    error: "",
    loading: Boolean(path),
  });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    api(path)
      .then((data) => alive && setState({ data, error: "", loading: false }))
      .catch(
        (e) =>
          alive && setState({ data: null, error: e.message, loading: false }),
      );
    return () => {
      alive = false;
    };
  }, [path, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
