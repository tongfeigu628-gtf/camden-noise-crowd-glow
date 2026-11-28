import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { residentSummary, timeAgo, type FeedbackItem } from '@/lib/resident-feedback';

export function DualFigures({ measured, items, location, compact = false }: { measured: number; items: FeedbackItem[]; location: string; compact?: boolean }) {
  const s = residentSummary(items, location);
  return <span className={`dual-figures${compact ? ' compact' : ''}`}>
    <span className="figure-measured">📟 Measured: <strong>{Math.round(measured)} dB</strong></span>
    <span className="figure-residents">👥 Residents: {s ? <>annoyance <strong>{s.average.toFixed(1)}/10</strong> ({s.people} {s.people === 1 ? 'person' : 'people'}){!compact && <> · most common: {s.commonTag}</>}</> : 'no feedback yet'}</span>
  </span>;
}

export function FeedbackList({ items, location, now }: { items: FeedbackItem[]; location: string; now: number }) {
  const [open, setOpen] = useState(false);
  const rows = items.filter(i => i.location === location);
  if (!rows.length) return null;
  const shown = open ? rows : rows.slice(0, 0);
  return <div className="feedback-list">
    <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide feedback' : `Show all feedback (${rows.length})`}</Button>
    {open && <ul>{shown.map(r => <li key={r.id}>
      <div className="feedback-row-top"><span className="feedback-score" data-high={r.annoyance >= 8}>{r.annoyance}/10</span><span className="feedback-tag">{r.tag}</span>{r.sample && <span className="sample-badge">Sample</span>}<span className="feedback-time">{timeAgo(r.createdAt, now)}</span></div>
      {r.comment && <p>{r.comment}</p>}
    </li>)}</ul>}
  </div>;
}
