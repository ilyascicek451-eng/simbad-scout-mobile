import { useCallback, useEffect, useRef, useState } from "react";
import { api, type ApiResult } from "./api";

/** Load one API resource; exposes reload so screens can refresh after an action.
 *  ``keep``: while reloading, the previous result stays on screen (no blank flash, the scroll position is kept). */
export function useApi<T>(path: string | null, opts: { keep?: boolean } = {}) {
  const [result, setResult] = useState<ApiResult<T> | null>(null);
  const request = useRef(0);
  const mounted = useRef(false);
  const keep = !!opts.keep;
  const load = useCallback(async (soft = false) => {
    if (!path) return;
    const id = ++request.current;
    if (!(keep && soft)) setResult(null);
    const next = await api<T>(path);
    if (mounted.current && id === request.current) setResult(next);
  }, [path, keep]);
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => { mounted.current = false; request.current += 1; };
  }, [load]);
  return { result, reload: () => load(true) };
}
