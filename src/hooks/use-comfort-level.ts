import { useCallback, useEffect, useState } from 'react';
import { COMFORT_DEFAULT, COMFORT_STORAGE_KEY, comfortValue } from '@/lib/comfort';

export function useComfortLevel() {
  const [threshold, setThreshold] = useState(COMFORT_DEFAULT);
  useEffect(() => {
    try { setThreshold(comfortValue(window.localStorage.getItem(COMFORT_STORAGE_KEY))); }
    catch { /* Storage may be blocked; keep the preference in memory. */ }
  }, []);
  const update = useCallback((value: number) => {
    const next = comfortValue(value);
    setThreshold(next);
    try { window.localStorage.setItem(COMFORT_STORAGE_KEY, String(next)); }
    catch { /* The control remains usable when storage is unavailable. */ }
  }, []);
  return { threshold, setThreshold: update };
}