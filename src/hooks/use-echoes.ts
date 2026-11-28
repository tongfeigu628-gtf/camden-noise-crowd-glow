import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { deviceId, ECHO_STORAGE_KEY } from '@/lib/resident-feedback';

function readStored(): string[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(ECHO_STORAGE_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
}

/** One "I hear this too" per device per item, remembered on this device. */
export function useEchoes() {
  const [echoed, setEchoed] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<string | null>(null);
  const queryClient = useQueryClient();
  useEffect(() => { setEchoed(new Set(readStored())); }, []);
  const echo = useCallback(async (key: string) => {
    if (echoed.has(key) || pending) return;
    setPending(key);
    const { error } = await supabase.from('feedback_echoes').insert({ feedback_key: key, device_id: deviceId() });
    setPending(null);
    if (error && error.code !== '23505') return;
    const next = new Set(echoed); next.add(key); setEchoed(next);
    try { localStorage.setItem(ECHO_STORAGE_KEY, JSON.stringify([...next])); } catch { /* memory only */ }
    void queryClient.invalidateQueries({ queryKey: ['live-reports'] });
  }, [echoed, pending, queryClient]);
  return { echoed, pending, echo };
}
