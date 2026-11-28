import { councilSummary, simulatedHistory, type LiveSummary } from '@/lib/live-data';
import HowWeJudge from '@/components/how-we-judge';
import CouncilEvidence from '@/components/council-evidence';
import { HIDDEN_NOISE_ACTION, placeSupport, residentSummary, type FeedbackItem } from '@/lib/resident-feedback';
export default function CouncilView({ live, hidden, feedback, initialStreet }: { live: LiveSummary[]; hidden: Set<string>; feedback: FeedbackItem[]; initialStreet?: string | undefined }) {
 const rows=councilSummary(simulatedHistory()); const top=rows[0];
 return <section className="council-view" aria-label="For the council">
  <div className="eyebrow">SIMULATED · 4-WEEK HISTORY</div>
  <h2>{top?.place.name} was over our 70 dB reference line after 11pm on <em>{top?.loudNights}</em> of the last 28 nights</h2>
  <p className="privacy-note">Illustrative history, not live evidence or calibrated measurements. Nights are grouped in London local time.</p>
  <HowWeJudge />
  <CouncilEvidence key={initialStreet} rows={rows} live={live} initialStreet={initialStreet} feedback={feedback} />
  {hidden.size > 0 && <section className="hidden-noise-section" aria-label="Hidden noise"><h3>Hidden noise</h3><p className="privacy-note">Not loud on the meter (under 70 dB), but at least 3 different residents rated it 8/10 or more. Phone readings miss most low-frequency sound.</p><ul>{rows.filter(r => hidden.has(r.place.id)).map(r => { const s = residentSummary(feedback, r.place.id); return <li key={r.place.id}><strong>{r.place.name}</strong> — 📟 {Math.round(r.place.noise)} dB · 👥 annoyance {s?.average.toFixed(1)}/10 ({s?.people} people) · most common: {s?.commonTag} · {placeSupport(feedback, r.place.id).people} people hear this too<br />Suggested action: {HIDDEN_NOISE_ACTION}</li>; })}</ul></section>}
  <div className="council-table-scroll"><table><thead><tr><th>Place</th><th>Loud nights / 28</th><th>Peak hour</th><th>Main source</th><th>Hear this too</th><th>Suggested action</th></tr></thead><tbody>{rows.map(row=><tr key={row.place.id}><th scope="row">{row.place.name}</th><td className="font-mono">{row.loudNights} / 28</td><td className="font-mono">{String(row.peakHour).padStart(2,'0')}:00</td><td>{row.source}</td><td className="font-mono">{placeSupport(feedback, row.place.id).people || '—'}</td><td>{row.action}</td></tr>)}</tbody></table></div>
 </section>;
}
