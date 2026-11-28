import { useServerFn } from '@tanstack/react-start';
import { submitReportWithComment } from '@/lib/feedback.functions';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Mic, MicOff, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { approximateDb, reportLocations, sources, type NoiseSource } from '@/lib/live-data';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import GuardianCertificate from '@/components/guardian-certificate';
import { recordDeviceReport, type GuardianReceipt } from '@/lib/guardian';
import { measuredComfortLimit, noiseComparison } from '@/lib/comfort-guidance';
import { COMFORT_MIN, COMFORT_MAX } from '@/lib/comfort';
import { deviceId, feedbackTags, type FeedbackTag } from '@/lib/resident-feedback';

export type MeasurementHandle = { startComfortMeasurement: () => void; startMeasurement: () => void };
type Props = { onReported: (id:string) => void; onComfortLimit: (db:number) => void; ref?: Ref<MeasurementHandle>; buttonLabel?: string };
export default function MeasurementPanel({onReported, onComfortLimit, ref, buttonLabel = 'Measure noise'}: Props) {
 const [open,setOpen] = useState(false);
 const [state,setState] = useState<'idle'|'starting'|'live'|'manual'>('idle');
 const [db,setDb] = useState(70);
 const [location,setLocation] = useState('venue');
 const [source,setSource] = useState('talking');
 const [message,setMessage] = useState('');
 const [saving,setSaving] = useState(false);
 const [annoyance,setAnnoyance] = useState(5);
 const [tag,setTag] = useState<string>(feedbackTags[0]);
 const [comment,setComment] = useState('');
 const [moderation,setModeration] = useState<string | null>(null);
 const submitWithComment = useServerFn(submitReportWithComment);
 const stream = useRef<MediaStream|null>(null);
 const audio = useRef<AudioContext|null>(null);
 const frame = useRef(0);
 const generation = useRef(0);
 const currentDb = useRef(70);
 const queryClient = useQueryClient();
 const [certificate, setCertificate] = useState<GuardianReceipt | null>(null);
 const [showCertificate, setShowCertificate] = useState(false);
 const deviceCount = useRef(0);
 const reporting = useRef(false);
 const [comfortMode, setComfortMode] = useState(false);
 const [comfortReading, setComfortReading] = useState<number | null>(null);
 const [hasReading, setHasReading] = useState(false);
 const panel = useRef<HTMLElement | null>(null);
 useImperativeHandle(ref, () => ({ startComfortMeasurement: () => {
  void start(true);
  requestAnimationFrame(() => panel.current?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}));
 }, startMeasurement: () => {
  // Called synchronously from the tap so the microphone can start on iOS.
  void start(false);
  requestAnimationFrame(() => panel.current?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}));
 } }));
 function stop() { generation.current++; cancelAnimationFrame(frame.current); stream.current?.getTracks().forEach(track => track.stop()); stream.current=null; const context=audio.current; audio.current=null; if(context && context.state !== 'closed') void context.close(); }
 useEffect(() => () => stop(),[]);
 useEffect(() => { const pause = () => { if(document.visibilityState === 'hidden') { stop(); setState('idle'); } }; document.addEventListener('visibilitychange',pause); return () => document.removeEventListener('visibilitychange',pause); },[]);
 async function start(forComfort = false) {
  stop(); const attempt = generation.current;
  setComfortMode(forComfort); setComfortReading(null); setHasReading(false);
  setOpen(true); setState('starting'); setMessage('');
  try {
   const Audio = window.AudioContext ?? (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
   if(!Audio || !navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
   // Construct and resume synchronously in the tap event, before permission awaits (iOS).
   const context = new Audio(); audio.current=context;
   const resumed = context.resume();
   const media = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
   if(generation.current !== attempt) { media.getTracks().forEach(track => track.stop()); return; }
   stream.current=media; await resumed;
   const analyser=context.createAnalyser(); analyser.fftSize=2048;
   const input=context.createMediaStreamSource(media); input.connect(analyser);
   const samples=new Float32Array(analyser.fftSize);
   let smooth: number|null=null; let last=0;
   setState('live');
   function measure(time:number) { if(generation.current !== attempt) return; analyser.getFloatTimeDomainData(samples); smooth=approximateDb(samples,smooth); currentDb.current=Math.round(smooth*10)/10; if(time-last>120) {setDb(currentDb.current);setHasReading(true);last=time;} frame.current=requestAnimationFrame(measure); }
   frame.current=requestAnimationFrame(measure);
   media.getAudioTracks().forEach(track => {track.onended=() => {stop();setState('manual');setMessage('Microphone stopped. Enter a reading instead.');};});
  } catch { if(generation.current !== attempt) return; stop(); setState('manual'); setMessage('Microphone unavailable or blocked. Enter a reading instead.'); }
 }
 async function report() {
  if (reporting.current) return;
  reporting.current = true;
  setSaving(true); setMessage('');
  const value=state === 'live' ? currentDb.current : db;
  const reportedLocation = location;
  try {
   const trimmed = comment.trim().slice(0,200);
   let saved: { id: string; created_at: string }; let feedbackState: 'saved'|'duplicate'|'failed';
   if (trimmed) {
    // Comments go through the server so they can be checked before publishing.
    const result = await submitWithComment({ data: { location: reportedLocation, db: Math.round(value*10)/10, source: source as NoiseSource, annoyance, tag: tag as FeedbackTag, comment: trimmed, deviceId: deviceId() } });
    if (!result.ok) { setModeration(result.reason === 'moderation' ? result.message : null); setMessage(result.reason === 'moderation' ? 'Nothing was saved yet. Edit your comment, then tap Report again.' : result.message); return; }
    saved = result.report; feedbackState = result.feedback;
   } else {
    const {data,error}=await supabase.from('noise_reports').insert({location:reportedLocation,db:value,source}).select('id,created_at').single();
    if(error) throw error;
    saved = data;
    const feedback = await supabase.from('resident_feedback').insert({report_id:saved.id,location:reportedLocation,annoyance,tag,comment:null,device_id:deviceId()});
    feedbackState = feedback.error?.code === '23505' ? 'duplicate' : feedback.error ? 'failed' : 'saved';
   }
   const alreadyCounted = feedbackState === 'duplicate';
   setComment(''); setModeration(null);
   deviceCount.current = recordDeviceReport(deviceCount.current);
   stop(); setState('idle');
   setCertificate({db:value,place:reportLocations.find(place=>place.id===reportedLocation)?.name ?? reportedLocation,createdAt:saved.created_at,count:deviceCount.current});
   setShowCertificate(true);
   onReported(reportedLocation); setMessage(alreadyCounted ? `Reported ${value.toFixed(1)} dB. Your feedback for this place is already counted tonight.` : feedbackState === 'failed' ? `Reported ${value.toFixed(1)} dB, but your feedback was not saved.` : `Reported ${value.toFixed(1)} dB with your feedback. Thank you!`);
   void queryClient.invalidateQueries({queryKey:['live-reports']}).catch(() => {});
  } catch {setMessage('Report not saved. Check your connection and try again.');}
  finally {setSaving(false);reporting.current=false;}
 }
 function finishComfortMeasurement() {
  setComfortReading(state === 'live' ? currentDb.current : db);
  stop(); setState('idle');
 }
 function chooseComfort(comfortable: boolean) {
  if (comfortReading === null) return;
  const limit = measuredComfortLimit(comfortReading, comfortable);
  onComfortLimit(limit); setComfortMode(false); setComfortReading(null);
  setMessage(`Your comfort limit is now ${limit} dB. Saved on this device.`);
 }
 return <section ref={panel} className="measure-section" aria-label="Measure noise">
  <Button className="measure-button" size="lg" onClick={() => void start()} disabled={state==='starting'}><Mic />{state==='starting' ? 'Starting microphone…' : buttonLabel}</Button>
  {!open && <p className="privacy-note">No login. No recordings. Just a reading.</p>}
  {open && <div className="measurement-panel">
   <div className="measurement-top"><span>{state==='live' ? 'MICROPHONE LIVE' : state==='manual' ? 'MANUAL READING' : 'NOISE READING'}</span><Button variant="ghost" size="icon" aria-label="Close measurement" onClick={() => {stop();setState('idle');setOpen(false);setComfortMode(false);setComfortReading(null);}}><X /></Button></div>
   <div className="db-reading"><output aria-label="Current decibels">{db.toFixed(1)}</output><span>dB</span></div>
   <p className="privacy-note">Approximate, uncalibrated dB. Audio stays on your phone; nothing is recorded or uploaded.</p>
   {comfortMode && <div className="comfort-measure-prompt">
    {comfortReading === null ? <Button disabled={state==='starting' || (state==='live' && !hasReading)} onClick={finishComfortMeasurement}>Use this reading for my comfort limit</Button> : <>
      <h3>Does this feel comfortable?</h3>
      <p>{comfortReading.toFixed(1)} dB · {noiseComparison(comfortReading).label}</p>
      <div className="comfort-answer-buttons"><Button onClick={() => chooseComfort(true)}>Yes, set as my limit</Button><Button variant="outline" onClick={() => chooseComfort(false)}>No, too loud</Button></div>
      <p className="privacy-note">“No, too loud” lowers the reading by 5 dB. Limits stay between {COMFORT_MIN} and {COMFORT_MAX} dB.</p>
    </>}
   </div>}
   {comfortReading === null && (state==='live' ? <Button variant="ghost" size="sm" onClick={() => {stop();setState('manual');}}><MicOff />Use manual reading</Button> : <><label className="field-label" htmlFor="manual-db">Enter a reading · 30–120 dB</label><Slider id="manual-db" aria-label="Manual decibel reading" min={30} max={120} step={0.1} value={[db]} onValueChange={values=>setDb(values[0] ?? 70)} />{state==='idle' && <Button variant="ghost" onClick={() => void start(comfortMode)}><Mic />Restart microphone</Button>}</>)}
   {!comfortMode && <>
   <label className="field-label" htmlFor="report-location">Location</label><select id="report-location" value={location} onChange={e=>setLocation(e.target.value)}>{reportLocations.map(place=><option value={place.id} key={place.id}>{place.name}</option>)}</select>
   {location==='venue' && <p className="privacy-note">Venue pin temporarily at Camden Town; exact address pending.</p>}
   <label className="field-label" htmlFor="report-source">Noise source</label><select id="report-source" value={source} onChange={e=>setSource(e.target.value)}>{sources.map(item=><option value={item} key={item}>{item[0]?.toUpperCase()}{item.slice(1)}</option>)}</select>
   <fieldset className="feedback-fields"><legend>Resident feedback</legend>
   <label className="field-label" htmlFor="annoyance">How much does this noise bother you? <strong className="font-mono">{annoyance}/10</strong></label>
   <Slider id="annoyance" aria-label="How much does this noise bother you?" min={1} max={10} step={1} value={[annoyance]} onValueChange={v=>setAnnoyance(v[0] ?? 5)} />
   <div className="feedback-tags" role="group" aria-label="What kind of noise?">{feedbackTags.map(t=><Button key={t} type="button" size="sm" variant={tag===t?'default':'outline'} aria-pressed={tag===t} onClick={()=>setTag(t)}>{t}</Button>)}</div>
   <label className="field-label" htmlFor="feedback-comment">Short comment (optional)</label>
   <input id="feedback-comment" className="feedback-comment" maxLength={200} value={comment} onChange={e=>{setComment(e.target.value); setModeration(null);}} aria-invalid={moderation ? true : undefined} aria-describedby={moderation ? 'comment-moderation' : undefined} placeholder="e.g. Bass through the walls after midnight" />
   {moderation && <p id="comment-moderation" className="moderation-note" role="alert">{moderation}</p>}
   <p className="privacy-note">Comments are checked before publishing for personal details and abuse, so everyone stays anonymous.</p>
   <p className="privacy-note">Counted once per place per night from this device. No name or contact details.</p>
   </fieldset>
   <Button className="report-button" disabled={saving||state==='starting'} onClick={() => void report()}><Send />{saving ? 'Reporting…' : 'Report'}</Button>
   </>}
   {message && <p className="report-message" role="status">{message}</p>}
  </div>}
  {certificate && <Button variant="ghost" size="sm" onClick={() => setShowCertificate(true)}>View certificate</Button>}
  {certificate && showCertificate && <GuardianCertificate receipt={certificate} onClose={() => setShowCertificate(false)} />}
 </section>;
}
