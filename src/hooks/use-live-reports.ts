import { useEffect, useState } from 'react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { liveQuery } from '@/lib/live-query';
export function useLiveReports() {
 const queryClient = useQueryClient();
 const { data, error } = useSuspenseQuery(liveQuery);
 const [status,setStatus] = useState('Connecting');
 const [pulse,setPulse] = useState<{ location:string; token:number } | null>(null);
 useEffect(() => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let subscribed = false;
  function refresh() { clearTimeout(timer); timer = setTimeout(() => { void queryClient.invalidateQueries({queryKey:liveQuery.queryKey}); },200); }
  const channel = supabase.channel(`camden-live-${crypto.randomUUID()}`)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'noise_reports'}, payload => { const location = payload.new['location']; if(typeof location === 'string') setPulse({location,token:Date.now()}); refresh(); })
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'live_report_state',filter:'id=eq.1'}, () => { setPulse(null); refresh(); })
   .subscribe(state => { setStatus(state === 'SUBSCRIBED' ? 'Live' : 'Reconnecting'); if(state === 'SUBSCRIBED') { if(subscribed) refresh(); subscribed = true; refresh(); } });
  const onVisible = () => { if(document.visibilityState === 'visible') refresh(); };
  document.addEventListener('visibilitychange',onVisible);
  return () => { clearTimeout(timer); document.removeEventListener('visibilitychange',onVisible); void supabase.removeChannel(channel); };
 },[queryClient]);
 return {data, status: error ? 'Connection interrupted' : status,pulse};
}
