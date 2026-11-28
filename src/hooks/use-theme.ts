import { useCallback, useEffect, useState } from 'react';
import { resolveTheme, themeChoice, THEME_STORAGE_KEY, type ResolvedTheme, type ThemeChoice } from '@/lib/theme';

/** Device-only preference; applied to <html data-theme> after hydration. */
export function useThemeChoice() {
  const [choice, setChoice] = useState<ThemeChoice>('auto');
  useEffect(() => { try { setChoice(themeChoice(window.localStorage.getItem(THEME_STORAGE_KEY))); } catch { /* storage blocked */ } }, []);
  useEffect(() => {
    const apply = () => { document.documentElement.dataset['theme'] = resolveTheme(choice, new Date()); };
    apply();
    const id = window.setInterval(apply, 60_000);
    return () => window.clearInterval(id);
  }, [choice]);
  const update = useCallback((next: ThemeChoice) => {
    setChoice(next);
    try { window.localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* keep in memory */ }
  }, []);
  return { choice, setChoice: update };
}

/** Current resolved theme, following changes made by the switch. */
export function useResolvedTheme(): ResolvedTheme {
  const [theme, setTheme] = useState<ResolvedTheme>('night');
  useEffect(() => {
    const read = () => setTheme(document.documentElement.dataset['theme'] === 'day' ? 'day' : 'night');
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return theme;
}
