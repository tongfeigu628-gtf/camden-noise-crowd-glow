import { useState } from 'react';
import { Info } from 'lucide-react';

export default function HowWeJudge() {
  const [open, setOpen] = useState(false);
  return <div className="how-we-judge">
    <button type="button" className="how-we-judge-toggle" aria-expanded={open} onClick={() => setOpen(v => !v)}><Info size={13} />How we judge noise</button>
    {open && <p className="how-we-judge-text">There is no single legal decibel limit in the UK. Councils judge noise nuisance by volume, duration, frequency, time of day and setting, not decibels alone. Our 70 dB line is a community reference, not a legal limit. Phone readings are approximate and not comparable with official measurements taken inside homes. That's why we show residents' experience next to the meter, and flag Hidden noise.</p>}
  </div>;
}
