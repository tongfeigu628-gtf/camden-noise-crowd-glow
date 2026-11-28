import { useEffect, type RefObject } from 'react';

/** Marks `.reveal` descendants with data-visible once they scroll into view. */
export function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current; if (!el) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>('.reveal'));
    if (!('IntersectionObserver' in window)) { items.forEach(i => { i.dataset['visible'] = 'true'; }); return; }
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { (e.target as HTMLElement).dataset['visible'] = 'true'; io.unobserve(e.target); } }), { threshold: 0.15 });
    items.forEach(i => io.observe(i)); return () => io.disconnect();
  }, [root]);
}
