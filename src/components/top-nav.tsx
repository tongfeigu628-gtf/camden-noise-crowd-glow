import { Link } from '@tanstack/react-router';
import { AudioLines, CloudSun, Home, Landmark, Mic, Moon, Sun, SunMoon, Users } from 'lucide-react';
import { useThemeChoice } from '@/hooks/use-theme';
import type { ThemeChoice } from '@/lib/theme';

export type NavView = 'home' | 'noise' | 'crowds' | 'council' | 'forecast' | 'measure';
const views: { id: Exclude<NavView, 'measure'>; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'noise', label: 'Noise', icon: AudioLines },
  { id: 'crowds', label: 'Crowds', icon: Users },
  { id: 'council', label: 'For the council', icon: Landmark },
  { id: 'forecast', label: 'All places', icon: CloudSun },
];
const themes: { id: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { id: 'day', label: 'Day', icon: Sun }, { id: 'night', label: 'Night', icon: Moon }, { id: 'auto', label: 'Auto', icon: SunMoon },
];

export default function TopNav({ current }: { current: NavView }) {
  const { choice, setChoice } = useThemeChoice();
  return <nav className="top-nav" aria-label="Views">
    <div className="top-nav-links">
      {views.map(v => { const Icon = v.icon; return <Link key={v.id} to="/" search={v.id === 'home' ? {} : { view: v.id }} className="nav-pill" data-active={current === v.id} activeOptions={{ exact: true, includeSearch: true }} activeProps={{}} inactiveProps={{}}><Icon size={15} />{v.label}</Link>; })}
      <Link to="/measure" className="nav-pill" data-active={current === 'measure'}><Mic size={15} />Measure</Link>
    </div>
    <div className="theme-switch" role="group" aria-label="Theme">
      {themes.map(t => { const Icon = t.icon; return <button key={t.id} type="button" aria-pressed={choice === t.id} onClick={() => setChoice(t.id)} title={t.id === 'auto' ? 'Auto: night 19:00–07:00 London time' : t.label}><Icon size={13} /><span>{t.label}</span></button>; })}
    </div>
  </nav>;
}
