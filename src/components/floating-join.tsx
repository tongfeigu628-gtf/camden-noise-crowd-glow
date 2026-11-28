import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { SHARE_URL, ShareQrDialog } from '@/components/demo-actions';

const SHORT = SHARE_URL.replace('https://', '');

/** Always-available join entry: QR card on large screens, Share button on phones. Uses the fixed published URL. */
export default function FloatingJoin() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  async function share() {
    if (navigator.share) { try { await navigator.share({ title: 'QuietCast', text: 'Measure the noise around you', url: SHARE_URL }); } catch { /* dismissed */ } return; }
    try { await navigator.clipboard.writeText(SHARE_URL); toast('Link copied'); } catch { toast(SHARE_URL); }
  }
  if (!mounted) return null;
  return <>
    <div className="join-float join-desktop">
      <button type="button" className="join-card join-open" aria-label="Open full-screen QR code" onClick={() => setOpen(true)}>
        <strong>Scan to measure the noise</strong>
        <span className="join-qr"><QRCodeSVG value={SHARE_URL} size={180} marginSize={1} level="M" bgColor="#ffffff" fgColor="#000000" /></span>
        <span className="join-link">{SHORT}</span>
      </button>
    </div>
    <button type="button" className="join-float join-share" onClick={() => void share()}><Share2 size={18} />Share</button>
    <ShareQrDialog open={open} onOpenChange={setOpen} />
    <Toaster position="top-center" />
  </>;
}
