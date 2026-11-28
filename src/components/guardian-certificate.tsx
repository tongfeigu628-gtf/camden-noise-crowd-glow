import { useEffect, useState } from 'react';
import { Award, Download, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { certificateDate, guardianLevel, type GuardianReceipt } from '@/lib/guardian';
import { deliverFile } from '@/lib/file-download';

export default function GuardianCertificate({ receipt, onClose }: { receipt: GuardianReceipt; onClose: () => void }) {
  const [name, setName] = useState('');
  const [card, setCard] = useState<HTMLElement | null>(null);
  const [image, setImage] = useState<Blob | null>(null);
  const [message, setMessage] = useState('');
  const [exportError, setExportError] = useState(false);
  const [retry, setRetry] = useState(0);
  const level = guardianLevel(receipt.count);
  const filename = `camden-noise-guardian-${receipt.createdAt.slice(0, 10)}.png`;

  useEffect(() => {
    if (!card) return;
    let active = true;
    setImage(null); setExportError(false);
    async function prepareImage() {
      try {
        await document.fonts.ready;
        const { toBlob } = await import('html-to-image');
        if (!active || !card) return;
        const blob = await toBlob(card, { pixelRatio: 3 });
        if (!blob) throw new Error('No image');
        if (active) setImage(blob);
      } catch { if (active) setExportError(true); }
    }
    void prepareImage();
    return () => { active = false; };
  }, [card, name, receipt, retry]);

  async function share() {
    setMessage('');
    const url = window.location.hostname === 'localhost' ? 'https://camden-noise-crowd-glow.lovable.app/' : `${window.location.origin}/`;
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) {
        const file = image ? new File([image], filename, { type: 'image/png' }) : null;
        const files = file && navigator.canShare?.({ files: [file] }) ? [file] : null;
        await navigator.share({ title: 'QuietCast Noise Guardian', text: "Thank you for helping map Camden's noise", url, ...(files ? { files } : {}) });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage('Link copied.');
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setMessage(`Unable to share. Site link: ${url}`);
    }
  }

  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="guardian-dialog">
      <DialogTitle className="sr-only">QuietCast Noise Guardian</DialogTitle>
      <DialogDescription className="sr-only">Your report is saved. A community certificate celebrating your contribution.</DialogDescription>
      <article ref={setCard} className="guardian-card" aria-label="Guardian certificate">
        <div className="guardian-emblem"><Award size={44} strokeWidth={1.3} /></div>
        <div className="eyebrow">COMMUNITY CERTIFICATE</div>
        <h2>QuietCast Noise Guardian</h2>
        {name.trim() && <p className="guardian-name">{name.trim()}</p>}
        <p className="guardian-reading"><strong>{Number(receipt.db.toFixed(1))} dB</strong> at {receipt.place}<br /><span>{certificateDate(receipt.createdAt)} · London time</span></p>
        <p className="guardian-thanks">Thank you for helping map Camden's noise</p>
        <div className="guardian-level"><Award size={16} />{level.name}<span>{receipt.count} {receipt.count === 1 ? 'report' : 'reports'}</span></div>
        <div className="guardian-progress" role="progressbar" aria-valuenow={Math.min(receipt.count, level.target)} aria-valuemin={0} aria-valuemax={level.target} aria-label="Reports towards next level"><span style={{ width: `${Math.min(100, receipt.count / level.target * 100)}%` }} /></div>
        <p className="guardian-next">{level.next ? `${level.remaining} more ${level.remaining === 1 ? 'report' : 'reports'} to become a ${level.next}` : 'Quiet Champion level reached. Thank you for every contribution.'}</p>
        <footer>QuietCast community</footer>
        <small>Community recognition · approximate, uncalibrated reading</small>
      </article>
      <div><label className="field-label" htmlFor="guardian-first-name">Your first name <span>(optional)</span></label><input id="guardian-first-name" autoComplete="off" maxLength={40} value={name} onChange={event => { setImage(null); setMessage(''); setName(event.target.value); }} /><p className="privacy-note">Only on this certificate. Not uploaded or saved. Levels count reports made on this device.</p></div>
      <div className="guardian-actions"><Button disabled={!image} onClick={() => { if (image) void deliverFile(image, filename).catch(() => setMessage('Image could not be saved. Please try again.')); }}><Download />{image ? 'Save image' : exportError ? 'Image unavailable' : 'Preparing image…'}</Button><Button variant="outline" onClick={() => void share()}><Share2 />Share</Button></div>
      {exportError && <Button variant="ghost" onClick={() => setRetry(value => value + 1)}>Retry image</Button>}
      {message && <p className="privacy-note" role="status">{message}</p>}
    </DialogContent>
  </Dialog>;
}