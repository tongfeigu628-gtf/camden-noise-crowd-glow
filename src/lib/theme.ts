export type ThemeChoice = 'auto' | 'day' | 'night';
export type ResolvedTheme = 'day' | 'night';
export const THEME_STORAGE_KEY = 'camden-noise-theme';

/** Hour (0–23) in London, whatever the device's own time zone. */
export function londonHour(date: Date): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hourCycle: 'h23' }).format(date));
}
/** Auto: night from 19:00 until 07:00 London time. */
export function resolveTheme(choice: ThemeChoice, date: Date): ResolvedTheme {
  if (choice !== 'auto') return choice;
  const h = londonHour(date);
  return h >= 19 || h < 7 ? 'night' : 'day';
}
export function themeChoice(value: unknown): ThemeChoice {
  return value === 'day' || value === 'night' ? value : 'auto';
}
