import { useServerFn } from '@tanstack/react-start';
import { submitReportWithComment } from '@/lib/feedback.functions';
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { useSoundClassifier } from '@/hooks/use-sound-classifier';
import { resampleTo16k, suggestTag, type SoundGuess } from '@/lib/sound-tags';
import { Sparkles, ChevronDown, MapPin } from 'lucide-react';
import { annoyanceColor, defaultListening, heardSentence, heardTags, nearestAny, snapToPlace, sourceForTag, tagsLabel } from '@/lib/auto-report';
import { reverseGeocodeStreet, summarizeReading } from '@/lib/report-assist.functions';
import { typicalAt } from '@/lib/noise-forecast';
import { Mic, MicOff, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { approximateDb, energyAverageDb, frameDb, listeningOptions, MEASURE_MS, peakDb, reportLocations, type ListeningFrom } from '@/lib/live-data';
import { places } from '@/lib/camden-data';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import GuardianCertificate from '@/components/guardian-certificate';
import { recordDeviceReport, type GuardianReceipt } from '@/lib/guardian';
import { measuredComfortLimit, noiseComparison } from '@/lib/comfort-guidance';
import { COMFORT_MIN, COMFORT_MAX } from '@/lib/comfort';
import { deviceId, feedbackTags, type FeedbackTag } from '@/lib/resident-feedback';

export type MeasurementHandle = { startComfortMeasurement: () => void; startMeasurement: () => void; openComfortSheet: () => void };
type Props = { onReported: (id:string) => void; onComfortLimit: (db:number) => void; ref?: Ref<MeasurementHandle>; buttonLabel?: string };
export default function MeasurementPanel({onReported, onComfortLimit, ref, buttonLabel = 'Measure noise'}: Props) {
 const [open,setOpen] = useState(false);
 const [state,setState] = useState<'idle'|'starting'|'live'|'manual'|'done'>('idle');
 const [summary,setSummary] = useState<{avg:number;peak:number;at:Date}|null>(null);
 const [remaining,setRemaining] = useState(MEASURE_MS);
 const [listeningFrom,setListeningFrom] = useState<ListeningFrom|null>(null);
 const [street,setStreet] = useState<string|null>(null);
 const [locating,setLocating] = useState(false);
 const [aiSentence,setAiSentence] = useState<string|null>(null);
 const [details,setDetails] = useState(false);
 const [tags,setTags] = useState<FeedbackTag[]>([]);
 const geocode = useServerFn(reverseGeocodeStreet);
 const summarize = useServerFn(summarizeReading);
 const [consent,setConsent] = useState(false);
 const timer = useRef<ReturnType<typeof setTimeout>|null>(null);
 const [db,setDb] = useState(70);
 const [location,setLocation] = useState('venue');
 const [message,setMessage] = useState('');
 const [saving,setSaving] = useState(false);
 const [annoyance,setAnnoyance] = useState(5);
 const [tag,setTag] = useState<string>(feedbackTags[0]);
 const sound = useSoundClassifier();
 const [aiWindows,setAiWindows] = useState<SoundGuess[][]|null>(null);
 const tagPicked = useRef(false);
 const ai = useMemo(() => aiWindows ? suggestTag(aiWindows, listeningFrom==='Outside on the street') : null, [aiWindows, listeningFrom]);
 const heard = useMemo(() => aiWindows ? heardTags(aiWindows, listeningFrom==='Outside on the street') : null, [aiWindows, listeningFrom]);
 useEffect(() => { if (heard && !tagPicked.current) { setTags(heard.tags); if (heard.tags[0]) setTag(heard.tags[0]); } }, [heard]);
 const placeName = street ?? reportLocations.find(p=>p.id===location)?.name ?? location;
 // One plain-English sentence once reading, sound and place are known.
 useEffect(() => {
  if (state!=='done' || !summary || aiWindows===null || locating) return;
  let live = true; setAiSentence(null);
  const place = reportLocations.find(p=>p.id===location);
  summarize({data:{place:placeName,db:Math.round(summary.avg),peak:Math.round(summary.peak),feelsLike:noiseComparison(summary.avg).label,heard:heardSentence(tags)||'unclear sounds',when:summary.at.toLocaleString('en-GB',{weekday:'long',hour:'2-digit',minute:'2-digit'}),typical:place && place.id!=='venue' ? typicalAt(place,summary.at) : null}})
   .then(r=>{ if(live) setAiSentence(r.sentence); }).catch(()=>{});
  return () => { live=false; };
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [state, summary, aiWindows, locating, location, street]);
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
 useImperativeHandle(ref, () => ({ openComfortSheet: () => { stop(); setComfortMode(true); setComfortReading(null); setState('idle'); setMessage(''); setOpen(true); }, startComfortMeasurement: () => {
  void start(true);
  requestAnimationFrame(() => panel.current?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}));
 }, startMeasurement: () => {
  // Called synchronously from the tap so the microphone can start on iOS.
  void start(false);
  requestAnimationFrame(() => panel.current?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}));
 } }));
 function stop() { generation.current++; if(timer.current) clearTimeout(timer.current); timer.current=null; cancelAnimationFrame(frame.current); stream.current?.getTracks().forEach(track => track.stop()); stream.current=null; const context=audio.current; audio.current=null; if(context && context.state !== 'closed') void context.close(); }
 useEffect(() => () => stop(),[]);
 useEffect(() => { const pause = () => { if(document.visibilityState === 'hidden') { stop(); setState(prev => prev==='done' || prev==='manual' ? prev : 'idle'); } }; document.addEventListener('visibilitychange',pause); return () => document.removeEventListener('visibilitychange',pause); },[]);
 async function start(forComfort = false) {
  stop(); const attempt = generation.current;
  setComfortMode(forComfort); setAiWindows(null); setTags([]); setAiSentence(null); setDetails(false); tagPicked.current=false; setComfortReading(null); setHasReading(false); setSummary(null); setRemaining(MEASURE_MS);
  if(!forComfort) locate();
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
   // Raw PCM for on-device sound recognition; kept only in memory for this 3-second reading.
   const chunks:Float32Array[]=[]; const rate=context.sampleRate;
   if(!forComfort){ const proc=context.createScriptProcessor(4096,1,1); const mute=context.createGain(); mute.gain.value=0; proc.onaudioprocess=e=>{ if(generation.current===attempt) chunks.push(new Float32Array(e.inputBuffer.getChannelData(0))); }; input.connect(proc); proc.connect(mute); mute.connect(context.destination); }
   const samples=new Float32Array(analyser.fftSize);
   let smooth: number|null=null; let last=0; const frames:number[]=[]; const began=performance.now();
   setState('live');
   timer.current=setTimeout(() => { if(generation.current !== attempt) return; const avg=energyAverageDb(frames); if(forComfort){ stop(); setDb(avg); setComfortReading(avg); setState('idle'); return; } stop(); { const total=chunks.reduce((n,c)=>n+c.length,0); const pcm=new Float32Array(total); let o=0; for(const c of chunks){pcm.set(c,o);o+=c.length;} chunks.length=0; setAiWindows(sound.classify(resampleTo16k(pcm,rate)) ?? []); } setSummary({avg,peak:peakDb(frames),at:new Date()}); setDb(avg); setState('done'); }, MEASURE_MS);
   function measure(time:number) { if(generation.current !== attempt) return; analyser.getFloatTimeDomainData(samples); const instant=frameDb(samples); frames.push(instant); smooth=smooth===null?instant:smooth*0.85+instant*0.15; setRemaining(Math.max(0,MEASURE_MS-(performance.now()-began))); currentDb.current=Math.round(smooth*10)/10; if(time-last>120) {setDb(currentDb.current);setHasReading(true);last=time;} frame.current=requestAnimationFrame(measure); }
   frame.current=requestAnimationFrame(measure);
   media.getAudioTracks().forEach(track => {track.onended=() => {stop();setState('manual');setMessage('Microphone stopped. Enter a reading instead.');};});
  } catch { if(generation.current !== attempt) return; stop(); setState('manual'); setMessage('Microphone unavailable or blocked. Enter a reading instead.'); }
 }
 /** Automatic location: known place within 150 m, else street name; venue when location is off. Coordinates never stored. */
 function locate() {
  setLocation('venue'); setStreet(null); setListeningFrom(null);
  if(!navigator.geolocation) return;
  setLocating(true);
  navigator.geolocation.getCurrentPosition(async pos => {
   const at={latitude:pos.coords.latitude,longitude:pos.coords.longitude};
   setListeningFrom(defaultListening(pos.coords.accuracy, pos.coords.speed));
   const snap=snapToPlace(places,at);
   if(snap){ setLocation(snap.id); setLocating(false); return; }
   setLocation(nearestAny(places,at).id);
   try { const r=await geocode({data:{lat:at.latitude,lng:at.longitude}}); setStreet(r.street); } catch { /* keep nearest place */ }
   setLocating(false);
  }, () => { setLocation('venue'); setLocating(false); }, {enableHighAccuracy:true,timeout:8000,maximumAge:30000});
 }
 async function report() {
  if (reporting.current) return;
  reporting.current = true;
  setSaving(true); setMessage('');
  const value=state==='done' && summary ? summary.avg : state === 'live' ? currentDb.current : db;
  const reportedLocation = location;
  try {
   const trimmed = consent ? comment.trim().slice(0,200) : '';
   let saved: { id: string; created_at: string }; let feedbackState: 'saved'|'duplicate'|'failed';
   if (trimmed) {
    // Comments go through the server so they can be checked before publishing.
    const result = await submitWithComment({ data: { location: reportedLocation, db: Math.round(value*10)/10, source: sourceForTag(tags[0] ?? tag as FeedbackTag), streetName: street, annoyance, tag: tag as FeedbackTag, comment: trimmed, deviceId: deviceId(), aiTag: ai?.tag ?? null, aiConfidence: ai ? Math.round(ai.confidence*1000)/1000 : null, listeningFrom } });
    if (!result.ok) { setModeration(result.reason === 'moderation' ? result.message : null); setMessage(result.reason === 'moderation' ? 'Nothing was saved yet. Edit your comment, then tap Send report again.' : result.message); return; }
    saved = result.report; feedbackState = result.feedback;
   } else {
    const {data,error}=await supabase.from('noise_reports').insert({location:reportedLocation,db:value,source:sourceForTag(tags[0] ?? tag as FeedbackTag),street_name:street}).select('id,created_at').single();
    if(error) throw error;
    saved = data;
    const feedback = await supabase.from('resident_feedback').insert({report_id:saved.id,location:reportedLocation,annoyance,tag,comment:null,device_id:deviceId(),listening_from:listeningFrom,ai_tag:ai?.tag ?? null,ai_confidence:ai ? Math.round(ai.confidence*1000)/1000 : null});
    feedbackState = feedback.error?.code === '23505' ? 'duplicate' : feedback.error ? 'failed' : 'saved';
   }
   const alreadyCounted = feedbackState === 'duplicate';
   setComment(''); setModeration(null); setConsent(false); setSummary(null);
   deviceCount.current = recordDeviceReport(deviceCount.current);
   stop(); setState('idle');
   setCertificate({db:value,place:placeName,createdAt:saved.created_at,count:deviceCount.current});
   setShowCertificate(true);
   onReported(reportedLocation); setMessage(alreadyCounted ? `Reported ${value.toFixed(1)} dB. Your feedback for this place is already counted tonight.` : feedbackState === 'failed' ? `Reported ${value.toFixed(1)} dB, but your feedback was not saved.` : `Reported ${value.toFixed(1)} dB with your feedback. Thank you!`);
   void queryClient.invalidateQueries({queryKey:['live-reports']}).catch(() => {});
  } catch {setMessage('Report not saved. Check your connection and try again.');}
  finally {setSaving(false);reporting.current=false;}
 }
 function chooseComfort(comfortable: boolean) {
  if (comfortReading === null) return;
  const limit = measuredComfortLimit(comfortReading, comfortable);
  onComfortLimit(limit); setComfortMode(false); setComfortReading(null);
  setMessage(`Your comfort limit is now ${limit} dB. Saved on this device.`);
 }
 return <section ref={panel} className={`measure-section${open && comfortMode ? ' measure-sheet' : ''}`} aria-label="Measure noise">
  {!(open && comfortMode) && !(open && (state==='live' || state==='done')) && <Button className="measure-button" size="lg" onClick={() => void start()} disabled={state==='starting'}><Mic />{state==='starting' ? 'Starting microphone…' : buttonLabel}</Button>}
  {!open && <p className="privacy-note">No login. No recordings. Just a reading.</p>}
  {open && <div className="measurement-panel">
   <div className="measurement-top"><span>{state==='live' ? 'MICROPHONE LIVE' : state==='manual' ? 'MANUAL READING' : 'NOISE READING'}</span><Button variant="ghost" size="icon" aria-label="Close measurement" onClick={() => {stop();setState('idle');setOpen(false);setComfortMode(false);setComfortReading(null);}}><X /></Button></div>
   {state==='live' ? <div className="countdown-ring" role="timer" aria-label={`Measuring, ${Math.ceil(remaining/1000)} seconds left`}>
     <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" className="ring-track"/><circle cx="60" cy="60" r="54" className="ring-progress" style={{strokeDashoffset: `${339.3*(1-remaining/MEASURE_MS)}`}}/></svg>
     <div className="countdown-inner"><span className="countdown-sec">{Math.max(1,Math.ceil(remaining/1000))}</span><output aria-label="Current decibels">{db.toFixed(1)}</output><span>dB</span></div>
    </div>
   : !comfortMode && state==='done' && summary ? <div className="auto-report" aria-live="polite">
     <p className="auto-report-place"><MapPin size={14}/>{locating ? 'Finding your location…' : placeName} · {summary.at.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})} · {summary.at.toLocaleDateString('en-GB',{weekday:'long'})}</p>
     <p className="auto-report-main"><output aria-label="Average decibels">{Math.round(summary.avg)}</output> dB average · peak {Math.round(summary.peak)} dB · Feels like {(l=>l.startsWith('Camden')?l:'a '+l.toLowerCase())(noiseComparison(summary.avg).label)}</p>
     <p className="auto-report-heard"><Sparkles size={14}/>{aiWindows===null ? 'Recognising the sound…' : tags.length ? <>AI heard: {heardSentence(tags)} <span className="ai-chips"><span>{tagsLabel(tags)}</span></span></> : "Couldn't recognise the sound. Pick it in Edit details."}</p>
     {aiSentence ? <p className="auto-report-sentence">{aiSentence}</p> : aiWindows!==null && !locating && <p className="privacy-note">Writing a short summary…</p>}
     <Button variant="link" size="sm" onClick={() => void start()}>Measure again</Button>
    </div>
   : <div className="db-reading"><output aria-label="Current decibels">{db.toFixed(1)}</output><span>dB</span></div>}
   <p className="privacy-note">Approximate, uncalibrated dB. Audio stays on your phone; nothing is recorded or uploaded.</p>
   {comfortMode && <div className="comfort-measure-prompt">
    {comfortReading === null ? (state==='live' ? <p className="privacy-note">Hold still for 3 seconds…</p> : <Button className="measure-button" size="lg" disabled={state==='starting'} onClick={() => void start(true)}><Mic />{state==='starting' ? 'Starting microphone…' : 'Measure 3 seconds'}</Button>) : <>
      <h3>Does this feel comfortable?</h3>
      <p>{comfortReading.toFixed(1)} dB · {noiseComparison(comfortReading).label}</p>
      <div className="comfort-answer-buttons"><Button onClick={() => chooseComfort(true)}>Yes, set as my limit</Button><Button variant="outline" onClick={() => chooseComfort(false)}>No, too loud</Button></div>
      <p className="privacy-note">“No, too loud” lowers the reading by 5 dB. Limits stay between {COMFORT_MIN} and {COMFORT_MAX} dB.</p>
    </>}
   </div>}
   {comfortReading === null && state!=='done' && (state==='live' ? <Button variant="ghost" size="sm" onClick={() => {stop();setState('manual');}}><MicOff />Use manual reading</Button> : <><label className="field-label" htmlFor="manual-db">Enter a reading · 30–120 dB</label><Slider id="manual-db" aria-label="Manual decibel reading" min={30} max={120} step={0.1} value={[db]} onValueChange={values=>setDb(values[0] ?? 70)} />{state==='idle' && <Button variant="ghost" onClick={() => void start(comfortMode)}><Mic />Restart microphone</Button>}</>)}
   {!comfortMode && (state==='done' || state==='manual' || state==='idle') && <>
   <fieldset className="bother-scale"><legend>How much does it bother you?</legend>
    <div className="bother-buttons">{Array.from({length:10},(_,k)=>k+1).map(n=><button key={n} type="button" aria-pressed={annoyance===n} aria-label={`${n} out of 10`} style={{['--bother' as string]:annoyanceColor(n)}} onClick={()=>setAnnoyance(n)}>{n}</button>)}</div>
    <div className="bother-ends"><span>Not at all</span><span>Very much</span></div>
   </fieldset>
   <Button className="report-button" disabled={saving || locating} onClick={() => void report()}><Send />{saving ? 'Sending…' : locating ? 'Finding location…' : 'Send report'}</Button>
   <button type="button" className="details-toggle" aria-expanded={details} onClick={()=>setDetails(d=>!d)}>Edit details <ChevronDown size={16} className={details?'rotate-180':''}/></button>
   {details && <div className="feedback-fields">
   <label className="field-label" htmlFor="report-location">Location</label><select id="report-location" value={location} onChange={e=>{setLocation(e.target.value); setStreet(null);}}>{reportLocations.map(place=><option key={place.id} value={place.id}>{place.name}</option>)}</select>
   {street && <p className="privacy-note">Shown as {street}; filed under the nearest place on the map.</p>}
   <span className="field-label">What kind of noise? (pick up to two)</span>
   <div className="feedback-tags" role="group" aria-label="What kind of noise?">{feedbackTags.map(t=><Button key={t} type="button" size="sm" variant={tags.includes(t)?'default':'outline'} aria-pressed={tags.includes(t)} onClick={()=>{tagPicked.current=true; setTags(cur=>{ const next=cur.includes(t)?cur.filter(x=>x!==t):[...cur,t].slice(-2); if(next[0]) setTag(next[0]); return next; });}}>{t}</Button>)}</div>
   {ai && ai.top.length>0 && <div className="ai-chips">{ai.top.map(c=><span key={c.name}>{c.name} {Math.round(c.score*100)}%</span>)}</div>}
   <p className="privacy-note">Sound recognised on your phone by an AI model. Audio is never recorded or uploaded.</p>
   <label className="field-label" htmlFor="listening-from">Where are you listening from?</label>
   <select id="listening-from" value={listeningFrom ?? ''} onChange={e=>setListeningFrom((e.target.value || null) as ListeningFrom|null)}><option value="">Choose…</option>{listeningOptions.map(o=><option key={o} value={o}>{o}</option>)}</select>
   <label className="field-label" htmlFor="feedback-comment">Short comment (optional)</label>
   <input id="feedback-comment" className="feedback-comment" maxLength={200} value={comment} onChange={e=>{setComment(e.target.value); setModeration(null);}} aria-invalid={moderation ? true : undefined} />
   <label className="consent-row"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} /> Share my comment publicly (anonymous)</label>
   {comment.trim() && !consent && <p className="privacy-note">Your comment won't be sent unless you tick sharing.</p>}
   <p className="privacy-note">Comments are checked before publishing for personal details and abuse. Counted once per place per night from this device.</p>
   </div>}
   {moderation && <p id="comment-moderation" className="moderation-note" role="alert">{moderation}</p>}
   </>}
   {message && <p className="report-message" role="status">{message}</p>}
  </div>}
  {certificate && <Button variant="ghost" size="sm" onClick={() => setShowCertificate(true)}>View certificate</Button>}
  {certificate && showCertificate && <GuardianCertificate receipt={certificate} onClose={() => setShowCertificate(false)} />}
 </section>;
}
