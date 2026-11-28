import { afterEach, describe, expect, it, vi } from 'vitest';
import { GUARDIAN_COUNT_KEY, certificateDate, guardianLevel, recordDeviceReport, reportCount } from '@/lib/guardian';

afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });
describe('Device guardian milestones', () => {
  it('awards Listener at one report with four reports to the next level', () => {
    expect(guardianLevel(1)).toEqual({name:'Listener', next:'Noise Guardian', remaining:4, target:5});
  });
  it('awards Noise Guardian at five reports', () => {
    expect(guardianLevel(5)).toEqual({name:'Noise Guardian', next:'Quiet Champion', remaining:15, target:20});
  });
  it('awards Quiet Champion at twenty reports with no further target', () => {
    expect(guardianLevel(20)).toEqual({name:'Quiet Champion', next:null, remaining:0, target:20});
  });
  it('retains lower levels just below milestones', () => {
    expect(guardianLevel(4).name).toBe('Listener');
    expect(guardianLevel(19).name).toBe('Noise Guardian');
  });
  it('shows three remaining reports after two contributions', () => { expect(guardianLevel(2).remaining).toBe(3); });
  it('remembers confirmed contributions on this device', () => {
    expect(recordDeviceReport(0)).toBe(1);
    expect(recordDeviceReport(0)).toBe(2);
    expect(localStorage.getItem(GUARDIAN_COUNT_KEY)).toBe('2');
  });
  it('uses a session fallback when device storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(recordDeviceReport(4)).toBe(5);
  });
  it('rejects corrupt, negative and fractional stored counts', () => {
    for (const value of ['abc','-1','2.5','Infinity']) expect(reportCount(value)).toBe(0);
  });
  it('formats the saved timestamp in London time', () => {
    expect(certificateDate('2026-11-28T14:20:00Z')).toBe('28 Nov 2026, 14:20');
    expect(certificateDate('2026-07-28T14:20:00Z')).toBe('28 Jul 2026, 15:20');
  });
});