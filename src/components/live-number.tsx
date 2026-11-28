import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

/** Big dB reading that counts up, then drifts ±1–2 dB every 2–3 s like a live meter. */
export default function LiveNumber({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const target = Math.round(value);
  const [shown, setShown] = useState(target);
  useEffect(() => {
    if (reduced) { setShown(target); return; }
    let raf = 0; let timer = 0; const start = performance.now(); const from = Math.max(0, target - 25);
    const count = (t: number) => {
      const k = Math.min(1, (t - start) / 900); const eased = 1 - (1 - k) ** 3;
      setShown(Math.round(from + (target - from) * eased));
      if (k < 1) raf = requestAnimationFrame(count); else schedule();
    };
    const schedule = () => { timer = window.setTimeout(() => {
      const delta = (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.5 ? 1 : 2);
      setShown(Math.random() < 0.25 ? target : target + delta); schedule();
    }, 2000 + Math.random() * 1000); };
    raf = requestAnimationFrame(count);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(timer); };
  }, [target, reduced]);
  return <span className="live-number" aria-label={`${target} decibels`}>{shown}</span>;
}
