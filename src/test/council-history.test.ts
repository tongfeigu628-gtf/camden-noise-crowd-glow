import { describe, expect, it } from 'vitest';
import { actions, councilAction, councilSummary, simulatedHistory } from '@/lib/live-data';

describe('Realistic four-week council history', () => {
 const history = simulatedHistory();
 const rows = councilSummary(history);
 it.each([
  ['ballroom',26,'music'], ['inverness',23,'music'], ['lock',19,'crowds'],
  ['chalk',17,'music'], ['high-street',14,'busking'], ['stables',12,'crowds'],
  ['buck',6,'crowds'], ['camden-road',9,'traffic'], ['kentish',8,'traffic'],
  ['parkway',5,'music'], ['mornington',4,'traffic'], ['canal',0,'talking'],
 ])('%s has %i loud nights and %s as its main source', (id, count, source) => {
  const row = rows.find(item => item.place.id === id);
  expect(row?.loudNights).toBe(count);
  expect(row?.source).toBe(source);
 });
 it('sorts places by loud nights, highest first', () => {
  expect(rows.map(row => row.place.id)).toEqual(['ballroom','inverness','lock','chalk','high-street','stables','camden-road','kentish','buck','parkway','mornington','jamestown','arlington','canal','quiet-towpath','primrose','st-martins','gloucester-gate','library']);
 });
 it('recommends source-specific action only at ten or more loud nights', () => {
  expect(councilAction(10,'music')).toBe(actions.music);
  expect(councilAction(28,'traffic')).toBe('Raise with TfL');
 });
 it('keeps monitoring between five and nine loud nights', () => {
  expect(councilAction(5,'music')).toBe('Keep monitoring');
  expect(councilAction(9,'traffic')).toBe('Keep monitoring');
 });
 it('needs no action below five loud nights', () => {
  expect(councilAction(4,'traffic')).toBe('No action needed');
  expect(councilAction(0,'talking')).toBe('No action needed');
 });
 it('varies readings and peak hours across the four weeks', () => {
  expect(new Set(history.filter(row => row.place === 'ballroom').map(row => row.db)).size).toBeGreaterThan(10);
  expect(rows.find(row => row.place.id === 'ballroom')?.peakHour).toBe(1);
  expect(rows.find(row => row.place.id === 'lock')?.peakHour).toBe(23);
 });
});