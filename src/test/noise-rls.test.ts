import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const databaseAvailable = Boolean(process.env['PGHOST']);
function sql(query: string) {
  return execFileSync('psql', ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-c', query], { encoding: 'utf8' }).trim();
}
function publicClient() {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key || !['localhost', '127.0.0.1'].includes(new URL(url).hostname)) throw new Error('These tests require an isolated local backend.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function rejectedReport(location: string, db: number, source: string) {
  const { error } = await publicClient().from('noise_reports').insert({ location, db, source });
  return error?.message ?? 'accepted';
}

describe.skipIf(!databaseAvailable)('Anonymous noise report access (local database)', () => {
  it('allows valid anonymous reports with a server-stamped time', () => {
    expect(sql("BEGIN; INSERT INTO public.noise_reports(location,db,source,created_at) VALUES ('venue',70,'talking','2099-01-01') RETURNING created_at = now(); ROLLBACK;")).toBe('t');
  });
  it('rejects a location outside the thirteen allowed places through the access rule', async () => {
    expect(await rejectedReport('private-location',70,'talking')).toContain('row-level security policy');
  });
  it('rejects unrecognized noise sources through the access rule', async () => {
    expect(await rejectedReport('venue',70,'unrecognized')).toContain('row-level security policy');
  });
  it('rejects readings below 30 or above 120 through the access rule', async () => {
    expect(await rejectedReport('venue',29.9,'talking')).toContain('row-level security policy');
    expect(await rejectedReport('venue',120.1,'talking')).toContain('row-level security policy');
  });
  it('keeps the shared reset signal readable only for the designated state', async () => {
    expect(sql("SELECT qual FROM pg_policies WHERE schemaname='public' AND tablename='live_report_state' AND policyname='Public reset signal';")).toBe('(id = 1)');
    const { data, error } = await publicClient().from('live_report_state').select('id');
    expect(error).toBeNull();
    expect(data).toEqual([{ id: 1 }]);
  });
  it('does not allow anonymous report edits, deletions, or reset writes', () => {
    expect(sql("SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename IN ('noise_reports','live_report_state') AND cmd IN ('UPDATE','DELETE','ALL');")).toBe('0');
  });
});