import { useCallback, useEffect, useRef, useState } from 'react';

export type LivePosition = { latitude: number; longitude: number; accuracy: number; timestamp: number };
export function useLiveLocation() {
  const [position, setPosition] = useState<LivePosition | null>(null);
  const [tracking, setTracking] = useState(false);
  const [message, setMessage] = useState('');
  const watch = useRef<number | null>(null);
  const generation = useRef(0);
  const clear = useCallback(() => {
    generation.current++;
    if (watch.current !== null) navigator.geolocation?.clearWatch(watch.current);
    watch.current = null;
  }, []);
  const stop = useCallback(() => {
    clear(); setTracking(false); setPosition(null); setMessage('Location sharing stopped.');
  }, [clear]);
  const start = useCallback(() => {
    clear(); setPosition(null);
    if (!window.isSecureContext) { setTracking(false); setMessage('Location needs a secure HTTPS page.'); return; }
    if (!navigator.geolocation) { setTracking(false); setMessage('Location is not supported on this device.'); return; }
    const attempt = generation.current;
    setTracking(true); setMessage('Finding your location…');
    watch.current = navigator.geolocation.watchPosition(result => {
      if (generation.current !== attempt) return;
      setPosition({ latitude: result.coords.latitude, longitude: result.coords.longitude, accuracy: result.coords.accuracy, timestamp: result.timestamp });
      setMessage('');
    }, error => {
      if (generation.current !== attempt) return;
      setPosition(null);
      if (error.code === 1) { clear(); setTracking(false); setMessage('Location blocked. Allow location in your browser settings, then try again.'); }
      else setMessage(error.code === 3 ? 'Location timed out. Still trying…' : 'Location unavailable. Still trying…');
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
  }, [clear]);
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden' && watch.current !== null) { clear(); setTracking(false); setPosition(null); setMessage('Location paused. Tap Live location to resume.'); }
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => { clear(); document.removeEventListener('visibilitychange', onHidden); };
  }, [clear]);
  return { position, tracking, message, start, stop };
}