import { describe, expect, it } from 'vitest';
import { resolveTheme, themeChoice } from '@/lib/theme';

describe('Day / Night / Auto theme', () => {
  it('Auto is night from 19:00 London time', () => { expect(resolveTheme('auto', new Date('2026-11-28T19:00:00Z'))).toBe('night'); });
  it('Auto is night before 07:00 London time', () => { expect(resolveTheme('auto', new Date('2026-11-28T06:59:00Z'))).toBe('night'); });
  it('Auto is day from 07:00 to 18:59 London time', () => { expect(resolveTheme('auto', new Date('2026-11-28T07:00:00Z'))).toBe('day'); expect(resolveTheme('auto', new Date('2026-11-28T18:59:00Z'))).toBe('day'); });
  it('uses London summer time, not UTC', () => { expect(resolveTheme('auto', new Date('2026-07-01T18:30:00Z'))).toBe('night'); });
  it('Day and Night ignore the clock', () => { expect(resolveTheme('day', new Date('2026-11-28T23:00:00Z'))).toBe('day'); expect(resolveTheme('night', new Date('2026-11-28T12:00:00Z'))).toBe('night'); });
  it('falls back to Auto for unknown stored values', () => { expect(themeChoice('purple')).toBe('auto'); });
});
