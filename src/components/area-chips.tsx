import { Loader2 } from 'lucide-react';
import { areas, areaById } from '@/lib/areas';
import type { NearMe } from '@/hooks/use-near-me';

export default function AreaChips({ current, onSelect, nearMe, onNearMe }: { current: string; onSelect: (id: string) => void; nearMe?: NearMe; onNearMe?: () => void }) {
  const active = nearMe?.status === 'on' && nearMe.areaId === current;
  return <div className="area-chips-wrap">
    <div className="area-chips" role="group" aria-label="Area">
      {onNearMe && <button type="button" className="area-chip near-me-chip" aria-pressed={active} aria-busy={nearMe?.status === 'locating'} onClick={onNearMe}>
        {nearMe?.status === 'locating' ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <span aria-hidden="true">📍</span>}
        {' '}Near me{active ? ` · ${areaById(current).name}` : nearMe?.status === 'denied' ? ' · Location off' : ''}
      </button>}
      {areas.map(a => <button key={a.id} type="button" className="area-chip" aria-pressed={!active && a.id === current} onClick={() => onSelect(a.id)}>{a.name}</button>)}
    </div>
    {active && nearMe?.note && <p className="near-me-note" role="status">{nearMe.note}</p>}
  </div>;
}
