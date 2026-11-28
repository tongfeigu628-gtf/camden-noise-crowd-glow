import { describe, expect, it } from 'vitest';
import { actions, approximateDb, councilSummary, livePlaces, reportLocations, simulatedHistory } from '@/lib/live-data';
describe('Hackathon demo rules', () => {
 it('offers the venue first followed by the Camden places', () => { expect(reportLocations[0]?.id).toBe('venue'); expect(reportLocations).toHaveLength(20); });
 it('adds the venue only once it has active reports', () => { expect(livePlaces({summary:[],venueExists:false},'noise').some(place=>place.id==='venue')).toBe(false); expect(livePlaces({summary:[{location:'venue',average_db:95,report_count:1}],venueExists:true},'noise')[0]?.noise).toBe(95); });
 it('re-ranks noise by shared averages', () => { const result=livePlaces({summary:[{location:'canal',average_db:99,report_count:3}],venueExists:false},'noise'); expect(result[0]?.id).toBe('canal'); expect(result[0]?.noise).toBe(99); });
 it('converts RMS to approximate decibels and smooths readings', () => { expect(approximateDb(new Float32Array([0.1,-0.1]),null)).toBeCloseTo(80); expect(approximateDb(new Float32Array([0.1,-0.1]),70)).toBeCloseTo(71.5); });
 it('counts distinct nights above 70 dB after 11pm, not readings', () => { const result=councilSummary([{place:'ballroom',night:1,hour:23,db:71,source:'music'},{place:'ballroom',night:1,hour:0,db:90,source:'music'},{place:'ballroom',night:2,hour:23,db:70,source:'music'},{place:'ballroom',night:3,hour:12,db:90,source:'music'}]); expect(result.find(row=>row.place.id==='ballroom')?.loudNights).toBe(1); });
 it('simulates exactly 28 distinct nights for every Camden place', () => { const history=simulatedHistory(); expect(history).toHaveLength(19*28*3); expect(new Set(history.filter(row=>row.place==='ballroom').map(row=>row.night)).size).toBe(28); });
 it('maps music to licence review', () => {expect(actions.music).toBe('Review opening hours and licence conditions');});
 it('maps busking to pitch hours and amplifier rules', () => {expect(actions.busking).toBe('Set busking pitch hours and amplifier rules');});
 it('maps crowds to staggered closing times', () => {expect(actions.crowds).toBe('Stagger closing times');});
 it('maps traffic to TfL', () => {expect(actions.traffic).toBe('Raise with TfL');});
});
import { energyAverageDb, peakDb } from '@/lib/live-data';
describe('3-second measurement summary', () => {
 it('energy-averages dB rather than taking a plain mean', () => {
  expect(energyAverageDb([60, 60, 60])).toBe(60);
  expect(energyAverageDb([60, 80])).toBe(77); // plain mean would be 70
 });
 it('reports the peak level', () => { expect(peakDb([55.2, 71.46, 63])).toBe(71.5); });
});
