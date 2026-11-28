import { useEffect, useRef, useState } from 'react';
import type { AudioClassifier } from '@mediapipe/tasks-audio';
import type { SoundGuess } from '@/lib/sound-tags';

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-audio@1.2.3/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/1/yamnet.tflite';

/** Loads YAMNet in the browser on mount so it's ready before the tap. Audio never leaves the device. */
export function useSoundClassifier() {
  const ref = useRef<AudioClassifier | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => {
    let off = false;
    void (async () => {
      try {
        const { AudioClassifier, FilesetResolver } = await import('@mediapipe/tasks-audio');
        const files = await FilesetResolver.forAudioTasks(WASM);
        const c = await AudioClassifier.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL }, maxResults: 10 });
        if (off) { c.close(); return; }
        ref.current = c; setStatus('ready');
      } catch { if (!off) setStatus('failed'); }
    })();
    return () => { off = true; ref.current?.close(); ref.current = null; };
  }, []);
  /** Classify 16 kHz mono PCM into ~1 s windows of category scores; null if unavailable. */
  function classify(pcm16k: Float32Array): SoundGuess[][] | null {
    const c = ref.current; if (!c || pcm16k.length < 1000) return null;
    try {
      return c.classify(pcm16k, 16000).map(r => (r.classifications[0]?.categories ?? []).map(k => ({ name: k.displayName || k.categoryName, score: k.score })));
    } catch { return null; }
  }
  return { status, classify };
}
