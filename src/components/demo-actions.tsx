import { useState } from 'react';
import { Share2, Copy } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
export const SHARE_URL='https://camden-noise-crowd-glow.lovable.app/measure';
/** The full-screen join QR view, shared by the Share button and the floating join card. */
export function ShareQrDialog({open,onOpenChange}:{open:boolean;onOpenChange:(v:boolean)=>void}) {
 const [message,setMessage]=useState(''); const url=SHARE_URL;
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="share-dialog"><DialogTitle>Join QuietCast</DialogTitle><DialogDescription>Scan with your phone camera.</DialogDescription><div className="qr-surface"><QRCodeSVG value={url} size={420} marginSize={4} level="M" /></div><p className="share-url">{url}</p><Button variant="ghost" onClick={()=>void navigator.clipboard.writeText(url).then(()=>setMessage('Link copied.')).catch(()=>setMessage('Copy the link above.'))}><Copy />Copy link</Button>{message&&<p role="status">{message}</p>}</DialogContent></Dialog>;
}
export default function DemoActions() {
 const [sharing,setSharing]=useState(false);
 return <>
  <div className="demo-actions"><Button variant="ghost" size="sm" onClick={()=>setSharing(true)}><Share2 />Share</Button></div>
  <ShareQrDialog open={sharing} onOpenChange={setSharing} />
 </>;
}
