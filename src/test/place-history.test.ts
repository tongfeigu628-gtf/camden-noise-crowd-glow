import { describe, expect, it } from 'vitest';
import { places } from '@/lib/camden-data';
import { hourLabel, hourlyComfortTone, typicalNoiseByHour, visitingTimes } from '@/lib/place-history';

function profile(id: string, day: 'weekday' | 'weekend' = 'weekday') {
 const place = places.find(item => item.id === id);
 if (!place) throw new Error('Unknown test place');
 return typicalNoiseByHour(place,day);
}
describe('Typical daily noise patterns', () => {
 it('includes every hour of a 24-hour day exactly once', () => {
  for (const place of places) expect(typicalNoiseByHour(place,'weekday').map(row => row.hour)).toEqual(Array.from({length:24},(_,hour) => hour));
 });
 it.each(['lock','stables','buck'])('%s markets are loudest in the 11:00–18:00 window', id => {
  const rows=profile(id); const peak=visitingTimes(rows).loudestHour;
  expect(peak).toBeGreaterThanOrEqual(11); expect(peak).toBeLessThanOrEqual(18);
  expect(rows.filter(row => row.hour >= 11 && row.hour <= 18).every(row => row.db > (rows[4]?.db ?? Infinity) + 20)).toBe(true);
 });
 it.each(['ballroom','inverness'])('%s peaks in the 22:00–02:00 nightlife window', id => {
  const rows=profile(id); const peak=visitingTimes(rows).loudestHour;
  expect(peak >= 22 || peak <= 2).toBe(true);
  expect(rows.filter(row => row.hour >= 22 || row.hour <= 2).every(row => row.db > (rows[12]?.db ?? Infinity) + 20)).toBe(true);
 });
 it('keeps the canal quiet for most of the day', () => {
  expect(profile('canal').filter(row => row.db < 65)).toHaveLength(24);
  expect(visitingTimes(profile('canal'))).toEqual({quietStart:4,quietEnd:6,loudestHour:13});
 });
 it('raises weekend market and late-night venue activity', () => {
  expect(profile('lock','weekend')[14]?.db).toBe(84);
  expect(profile('ballroom','weekend')[23]?.db).toBe(95);
  expect(profile('lock','weekday')[14]?.db).toBe(80);
  expect(profile('ballroom','weekday')[23]?.db).toBe(90);
 });
 it('finds the quietest consecutive two-hour window including midnight rollover', () => {
  const rows=Array.from({length:24},(_,hour) => ({hour,db:hour===23 || hour===0 ? 40 : 80}));
  expect(visitingTimes(rows)).toEqual({quietStart:23,quietEnd:1,loudestHour:1});
  expect(hourLabel(1)).toBe('01:00');
 });
 it('classifies bars below the personal threshold as calm and others by noise intensity', () => {
  expect(hourlyComfortTone(64.9,65)).toBe('calm');
  expect(hourlyComfortTone(65,65)).toBe('loud');
  expect(hourlyComfortTone(80,65)).toBe('very-loud');
  expect(hourlyComfortTone(80,85)).toBe('calm');
 });
});