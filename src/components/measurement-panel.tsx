import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { approximateDb, reportLocations, sources } from '@/lib/live-data';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import GuardianCertificate from '@/components/guardian-certificate';
import { recordDeviceReport, type GuardianReceipt } from '@/lib/guardian';

type Props = { onReported: (id:string) => void };
export default function MeasurementPanel({onReported}: Props) {
 const [open,setOpen] = useState(false);
 const [state,setState] = useState<'idle'|'starting'|'live'|'manual'>('idle');
 const [db,setDb] = useState(70);
 const [location,setLocation] = useState('venue');
 const [source,setSource] = useState('talking');
 const [message,setMessage] = useState('');
 const [saving,setSaving] = useState(false);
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
 function stop() { generation.current++; cancelAnimationFrame(frame.current); stream.current?.getTracks().forEach(track => track.stop()); stream.current=null; const context=audio.current; audio.current=null; if(context && context.state !== 'closed') void context.close(); }
 useEffect(() => () => stop(),[]);
 useEffect(() => { const pause = () => { if(document.visibilityState === 'hidden') { stop(); setState('idle'); } }; document.addEventListener('visibilitychange',pause); return () => document.removeEventListener('visibilitychange',pause); },[]);
 async function start() {
  stop(); const attempt = generation.current;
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
   function measure(time:number) { if(generation.current !== attempt) return; analyser.getFloatTimeDomainData(samples); smooth=approximateDb(samples,smooth); currentDb.current=Math.round(smooth*10)/10; if(time-last>120) {setDb(currentDb.current);last=time;} frame.current=requestAnimationFrame(measure); }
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
   const {data: saved,error}=await supabase.from('noise_reports').insert({location:reportedLocation,db:value,source}).select('created_at').single();
   if(error) throw error;
   deviceCount.current = recordDeviceReport(deviceCount.current);
   stop(); setState('idle');
   setCertificate({db:value,place:reportLocations.find(place=>place.id===reportedLocation)?.name ?? reportedLocation,createdAt:saved.created_at,count:deviceCount.current});
   setShowCertificate(true);
   onReported(reportedLocation); setMessage(`Reported ${value.toFixed(1)} dB. Thank you!`);
   void queryClient.invalidateQueries({queryKey:['live-reports']}).catch(() => {});
  } catch {setMessage('Report not saved. Check your connection and try again.');}
  finally {setSaving(false);reporting.current=false;}
 }
 return <section className="measure-section" aria-label="Measure noise">
  <Button className="measure-button" size="lg" onClick={() => void start()} disabled={state==='starting'}><Mic />{state==='starting' ? 'Starting microphone…' : 'Measure noise'}</Button>
  {!open && <p className="privacy-note">No login. No recordings. Just a reading.</p>}
  {open && <div className="measurement-panel">
   <div className="measurement-top"><span>{state==='live' ? 'MICROPHONE LIVE' : state==='manual' ? 'MANUAL READING' : 'NOISE READING'}</span><Button variant="ghost" size="icon" aria-label="Close measurement" onClick={() => {stop();setState('idle');setOpen(false);}}><X /></Button></div>
   <div className="db-reading"><output aria-label="Current decibels">{db.toFixed(1)}</output><span>dB</span></div>
   <p className="privacy-note">Approximate, uncalibrated dB. Audio stays on your phone; nothing is recorded or uploaded.</p>
   {state==='live' ? <Button variant="ghost" size="sm" onClick={() => {stop();setState('manual');}}><MicOff />Use manual reading</Button> : <><label className="field-label" htmlFor="manual-db">Enter a reading · 30–120 dB</label><Slider id="manual-db" aria-label="Manual decibel reading" min={30} max={120} step={0.1} value={[db]} onValueChange={values=>setDb(values[0] ?? 70)} />{state==='idle' && <Button variant="ghost" onClick={() => void start()}><Mic />Restart microphone</Button>}</>}
   <label className="field-label" htmlFor="report-location">Location</label><select id="report-location" value={location} onChange={e=>setLocation(e.target.value)}>{reportLocations.map(place=><option value={place.id} key={place.id}>{place.name}</option>)}</select>
   {location==='venue' && <p className="privacy-note">Venue pin temporarily at Camden Town; exact address pending.</p>}
   <label className="field-label" htmlFor="report-source">Noise source</label><select id="report-source" value={source} onChange={e=>setSource(e.target.value)}>{sources.map(item=><option value={item} key={item}>{item[0]?.toUpperCase()}{item.slice(1)}</option>)}</select>
   <Button className="report-button" disabled={saving||state==='starting'} onClick={() => void report()}><Send />{saving ? 'Reporting…' : 'Report'}</Button>
   {message && <p className="report-message" role="status">{message}</p>}
  </div>}
  {certificate && <Button variant="ghost" size="sm" onClick={() => setShowCertificate(true)}>View certificate</Button>}
  {certificate && showCertificate && <GuardianCertificate receipt={certificate} onClose={() => setShowCertificate(false)} />}
 </section>;
}
