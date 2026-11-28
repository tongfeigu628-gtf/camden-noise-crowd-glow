export const GUARDIAN_COUNT_KEY = 'camden-noise-device-report-count';
export type GuardianReceipt = { db: number; place: string; createdAt: string; count: number };

export function reportCount(value: string | null): number {
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

export function guardianLevel(count: number) {
  if (count >= 20) return { name: 'Quiet Champion', next: null, remaining: 0, target: 20 };
  if (count >= 5) return { name: 'Noise Guardian', next: 'Quiet Champion', remaining: 20 - count, target: 20 };
  return { name: 'Listener', next: 'Noise Guardian', remaining: 5 - count, target: 5 };
}

// Called only after a confirmed insert; storage failures must not fail a saved report.
export function recordDeviceReport(fallback: number): number {
  let count = fallback;
  try { count = Math.max(count, reportCount(localStorage.getItem(GUARDIAN_COUNT_KEY))); } catch { /* private browsing */ }
  count += 1;
  try { localStorage.setItem(GUARDIAN_COUNT_KEY, String(count)); } catch { /* session-only fallback */ }
  return count;
}

export function certificateDate(createdAt: string): string {
  const date = new Date(createdAt);
  const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' }).format(date);
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/London' }).format(date);
  return `${day}, ${time}`;
}