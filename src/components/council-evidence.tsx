import type { FeedbackItem } from '@/lib/resident-feedback';
import { useState } from 'react';
import { Check, Copy, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { evidenceSummary, evidenceText, type CouncilRow } from '@/lib/council-evidence';
import type { LiveSummary } from '@/lib/live-data';

export default function CouncilEvidence({ rows, live, initialStreet, feedback = [] }: { rows: CouncilRow[]; live: LiveSummary[]; initialStreet?: string | undefined; feedback?: FeedbackItem[] }) {
  const [open, setOpen] = useState(Boolean(initialStreet));
  const [street, setStreet] = useState(initialStreet ?? rows[0]?.place.id ?? '');
  const [generated, setGenerated] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState('');
  const [fallback, setFallback] = useState(false);
  const [busy, setBusy] = useState(false);
  const row = rows.find(item => item.place.id === generated);
  const summary = row ? evidenceSummary(row, live, feedback) : null;
  const text = summary ? evidenceText(summary) : '';
  const copied = copiedText === text && text !== '';

  async function copyText() {
    setBusy(true);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setFallback(false);
    } catch {
      setFallback(true);
    } finally {
      setBusy(false);
    }
  }

  return <div className="council-evidence">
    <Button variant="outline" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls="evidence-builder"><FileText />Create evidence report</Button>
    {open && <div id="evidence-builder">
      <form className="evidence-form" onSubmit={event => { event.preventDefault(); setGenerated(street); setCopiedText(''); setFallback(false); }}>
        <div><label className="field-label" htmlFor="evidence-street">Street / place</label><select id="evidence-street" value={street} onChange={event => setStreet(event.target.value)}>{rows.map(item => <option key={item.place.id} value={item.place.id}>{item.place.name}</option>)}</select></div>
        <Button type="submit" disabled={!street}><FileText />Generate summary</Button>
      </form>
      {summary && <article className="evidence-card" aria-label="Evidence report summary">
        <div className="eyebrow">COUNCIL SUMMARY · SAMPLE HISTORY</div>
        <h3>{summary.street}</h3>
        <dl className="evidence-facts">
          <div><dt>Loud nights / 28</dt><dd>{summary.loudNights} / 28</dd></div>
          <div><dt>Peak hour</dt><dd>{summary.peakHour}</dd></div>
          <div><dt>Main source</dt><dd>{summary.source}</dd></div>
          <div><dt>Resident reports · last 10 min</dt><dd>{summary.residentReports}</dd></div>
          <div><dt>“I hear this too”</dt><dd>{summary.support}{summary.sampleSupport ? <small> · {summary.sampleSupport} sample</small> : null}</dd></div>
        </dl>
        <div className="evidence-action"><span>Suggested action</span><strong>{summary.action}</strong></div>
        <p className="privacy-note">Loud nights, peak hour, source and action use simulated history, not measured evidence. Resident reports count anonymous submissions, not unique or verified residents; readings are uncalibrated.</p>
        <Button variant="outline" disabled={busy} onClick={() => void copyText()}>{copied ? <Check /> : <Copy />}{copied ? 'Copied' : 'Copy text'}</Button>
        <span className="evidence-copy-status" role="status">{copied ? 'Summary copied.' : fallback ? 'Clipboard unavailable. Select and copy the text below.' : ''}</span>
        {fallback && <textarea className="evidence-copy-fallback" aria-label="Report text to copy" readOnly value={text} onFocus={event => event.currentTarget.select()} />}
      </article>}
    </div>}
  </div>;
}