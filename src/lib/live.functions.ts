import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import type { LiveData } from './live-data';
export const readLiveData = createServerFn({ method: 'GET' }).handler(async (): Promise<LiveData> => {
 const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
 const url = process.env['SUPABASE_URL'];
 if (!key || !url) throw new Error('Live reports are unavailable.');
 const client = createClient<Database>(url,key, { auth: { persistSession:false, autoRefreshToken:false }, global: { fetch: (input,init) => { const headers = new Headers(init?.headers); if(key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization'); headers.set('apikey',key); return fetch(input,{...init,headers}); } } });
 const fetchedAt = Date.now();
 const [summary, venue, reports, feedback, measured, raters, echoes] = await Promise.all([
  client.rpc('noise_live_summary'),
  client.from('noise_reports').select('id', { count:'exact',head:true }).eq('location','venue'),
  client.from('noise_reports').select('location,db,created_at').gte('created_at',new Date(fetchedAt - 60 * 60_000).toISOString()).order('created_at',{ascending:false}).limit(10000),
  client.from('resident_feedback').select('id,location,annoyance,tag,comment,created_at').gte('created_at',new Date(fetchedAt - 28 * 86_400_000).toISOString()).order('created_at',{ascending:false}).limit(2000),
  client.rpc('noise_measured_28d'),
  client.rpc('feedback_high_raters'),
  client.rpc('feedback_echo_counts'),
 ]);
 if (summary.error || venue.error || reports.error || feedback.error || measured.error || raters.error) throw new Error('Unable to load live reports.');
 return { summary: summary.data ?? [], venueExists: (venue.count ?? 0) > 0, reports: reports.data ?? [], fetchedAt, feedback: feedback.data ?? [], measured28: (measured.data ?? []).map(r => ({ location: r.location, average_db: Number(r.average_db) })), highRaters: (raters.data ?? []).map(r => ({ location: r.location, devices: Number(r.devices) })), echoes: echoes.error ? [] : (echoes.data ?? []).map(r => ({ key: r.feedback_key, people: Number(r.people) })) };
});
