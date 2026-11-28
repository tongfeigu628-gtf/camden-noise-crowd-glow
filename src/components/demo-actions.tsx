import { useEffect, useState } from 'react';
import { Share2, Copy, Trash2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { resetLiveReports } from '@/lib/live.functions';
export const SHARE_URL='https://camden-noise-crowd-glow.lovable.app/measure';
/** The full-screen join QR view, shared by the Share button and the floating join card. */
export function ShareQrDialog({open,onOpenChange}:{open:boolean;onOpenChange:(v:boolean)=>void}) {
 const [message,setMessage]=useState(''); const url=SHARE_URL;
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="share-dialog"><DialogTitle>Join QuietCast</DialogTitle><DialogDescription>Scan with your phone camera.</DialogDescription><div className="qr-surface"><QRCodeSVG value={url} size={420} marginSize={4} level="M" /></div><p className="share-url">{url}</p><Button variant="ghost" onClick={()=>void navigator.clipboard.writeText(url).then(()=>setMessage('Link copied.')).catch(()=>setMessage('Copy the link above.'))}><Copy />Copy link</Button>{message&&<p role="status">{message}</p>}</DialogContent></Dialog>;
}
export default function DemoActions() {
 const [sharing,setSharing]=useState(false); const [admin,setAdmin]=useState(false); const [reset,setReset]=useState(false); const [passcode,setPasscode]=useState(''); const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 const clear=useServerFn(resetLiveReports);const queryClient=useQueryClient();
 useEffect(()=>{const current=new URL(window.location.href);setAdmin(current.searchParams.get('admin')==='1');},[]);
 async function clearReports() {setBusy(true);setMessage('');try {await clear({data:{passcode}});setPasscode('');await queryClient.invalidateQueries({queryKey:['live-reports']});setMessage('Live reports cleared for everyone.');} catch(error) {setMessage(error instanceof Error ? error.message : 'Unable to clear reports.');} finally {setBusy(false);}}
 return <>
  <div className="demo-actions"><Button variant="ghost" size="sm" onClick={()=>setSharing(true)}><Share2 />Share</Button>{admin&&<Button variant="ghost" size="sm" onClick={()=>{setReset(true);setMessage('');}}><Trash2 />Clear live reports</Button>}</div>
  <ShareQrDialog open={sharing} onOpenChange={setSharing} />
  <Dialog open={reset} onOpenChange={value=>{setReset(value);if(!value)setPasscode('');}}><DialogContent><DialogTitle>Clear live reports?</DialogTitle><DialogDescription>Everyone starts fresh. Previous reports are archived, not permanently deleted.</DialogDescription><label className="field-label" htmlFor="presenter-passcode">Presenter passcode</label><input id="presenter-passcode" type="password" autoComplete="off" value={passcode} onChange={e=>setPasscode(e.target.value)} /><Button variant="default" disabled={!passcode||busy} onClick={()=>void clearReports()}><Trash2 />{busy?'Clearing…':'Clear live reports'}</Button>{message&&<p role="status">{message}</p>}</DialogContent></Dialog>
 </>;
}
