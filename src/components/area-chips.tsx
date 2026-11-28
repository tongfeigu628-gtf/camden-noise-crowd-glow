import { areas } from '@/lib/areas';

export default function AreaChips({ current, onSelect }: { current: string; onSelect: (id: string) => void }) {
  return <div className="area-chips" role="group" aria-label="Area">
    {areas.map(a => <button key={a.id} type="button" className="area-chip" aria-pressed={a.id === current} onClick={() => onSelect(a.id)}>{a.name}</button>)}
  </div>;
}
