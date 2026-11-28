import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Minus, QrCode, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { SHARE_URL, ShareQrDialog } from '@/components/demo-actions';

const KEY = 'quietcast-join-minimised';
const SHORT = SHARE_URL.replace('https://', '');

/** Always-available join entry: QR card on large screens, Share button on phones. Uses the fixed published URL. */
export default function FloatingJoin() {
  const [mounted, setMounted] = useState(false);
  const [minimised, setMinimised] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { setMounted(true); setMinimised(localStorage.getItem(KEY) === '1'); }, []);
  const setMin = (v: boolean) => { setMinimised(v); localStorage.setItem(KEY, v ? '1' : '0'); };
  async function share() {
    if (navigator.share) { try { await navigator.share({ title: 'QuietCast', text: 'Measure the noise around you', url: SHARE_URL }); } catch { /* dismissed */ } return; }
    try { await navigator.clipboard.writeText(SHARE_URL); toast('Link copied'); } catch { toast(SHARE_URL); }
  }
  if (!mounted) return null;
  return <>
    <div className="join-float join-desktop">
      {minimised
        ? <button type="button" className="join-mini" aria-label="Show join QR code" onClick={() => setMin(false)}><QrCode size={22} /></button>
        : <div className="join-card">
            <button type="button" className="join-min" aria-label="Minimise join QR code" onClick={() => setMin(true)}><Minus size={14} /></button>
            <button type="button" className="join-open" aria-label="Open full-screen QR code" onClick={() => setOpen(true)}>
              <span className="join-qr"><QRCodeSVG value={SHARE_URL} size={120} marginSize={1} level="M" /></span>
              <strong>Scan to measure</strong>
              <span className="join-link">{SHORT}</span>
            </button>
          </div>}
    </div>
    <button type="button" className="join-float join-share" onClick={() => void share()}><Share2 size={18} />Share</button>
    <ShareQrDialog open={open} onOpenChange={setOpen} />
    <Toaster position="top-center" />
  </>;
}
