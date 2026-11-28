import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calmPlaceCount, COMFORT_DEFAULT, COMFORT_MAX, COMFORT_MIN, COMFORT_STORAGE_KEY, comfortValue, isCalmForYou } from '@/lib/comfort';
import { useComfortLevel } from '@/hooks/use-comfort-level';
import { places } from '@/lib/camden-data';
import { livePlaces } from '@/lib/live-data';

describe('Personal comfort rules', () => {
  it('defaults to 65 dB', () => {
    expect(COMFORT_DEFAULT).toBe(65);
    expect(comfortValue(null)).toBe(65);
  });
  it('limits the preference to 50–85 dB', () => {
    expect(COMFORT_MIN).toBe(50); expect(COMFORT_MAX).toBe(85);
    expect(comfortValue(49)).toBe(50); expect(comfortValue(86)).toBe(85);
  });
  it('classifies only places strictly under the threshold as calm', () => {
    expect(isCalmForYou(64.9,65)).toBe(true);
    expect(isCalmForYou(65,65)).toBe(false);
    expect(isCalmForYou(65.1,65)).toBe(false);
  });
  it('counts qualifying locations without removing other locations', () => {
    expect(calmPlaceCount(places,65)).toBe(8);
    expect(calmPlaceCount(places,70)).toBe(11);
    expect(calmPlaceCount(places,50)).toBe(2);
    expect(calmPlaceCount(places,85)).toBe(19);
    expect(places).toHaveLength(19);
  });
  it('uses shared live averages rather than stale sample noise', () => {
    const locations=livePlaces({summary:[{location:'canal',average_db:80,report_count:1}],venueExists:false},'noise');
    expect(calmPlaceCount(locations,65)).toBe(7);
    const withVenue=livePlaces({summary:[{location:'venue',average_db:60,report_count:1}],venueExists:true},'noise');
    expect(calmPlaceCount(withVenue,65)).toBe(9);
  });
});

describe('Device-only comfort preference', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });
  it('uses 65 on a new device without writing over storage on mount', () => {
    const { result }=renderHook(useComfortLevel);
    expect(result.current.threshold).toBe(65);
    expect(localStorage.getItem(COMFORT_STORAGE_KEY)).toBeNull();
  });
  it('restores an existing setting without replacing it with the default', () => {
    localStorage.setItem(COMFORT_STORAGE_KEY,'75');
    const { result }=renderHook(useComfortLevel);
    expect(result.current.threshold).toBe(75);
    expect(localStorage.getItem(COMFORT_STORAGE_KEY)).toBe('75');
  });
  it('remembers changes for the next visit on this device', () => {
    const { result, unmount }=renderHook(useComfortLevel);
    act(() => result.current.setThreshold(70));
    expect(localStorage.getItem(COMFORT_STORAGE_KEY)).toBe('70');
    unmount();
    expect(renderHook(useComfortLevel).result.current.threshold).toBe(70);
  });
  it('falls back safely when stored values are corrupt', () => {
    localStorage.setItem(COMFORT_STORAGE_KEY,'invalid');
    expect(renderHook(useComfortLevel).result.current.threshold).toBe(65);
  });
  it('remains usable when device storage is blocked', () => {
    vi.spyOn(Storage.prototype,'getItem').mockImplementation(() => {throw new Error('blocked');});
    vi.spyOn(Storage.prototype,'setItem').mockImplementation(() => {throw new Error('blocked');});
    const { result }=renderHook(useComfortLevel);
    act(() => result.current.setThreshold(80));
    expect(result.current.threshold).toBe(80);
  });
});