import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLiveLocation } from '@/hooks/use-live-location';

describe('Private live device location', () => {
  let success: PositionCallback | undefined;
  let failure: PositionErrorCallback | null | undefined;
  const clearWatch = vi.fn();
  const watchPosition = vi.fn((onPosition: PositionCallback, onError?: PositionErrorCallback | null) => { success = onPosition; failure = onError; return 42; });
  beforeEach(() => {
    success = undefined; failure = undefined; vi.clearAllMocks();
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition, clearWatch } });
  });
  afterEach(cleanup);
  function reading(latitude: number, longitude: number): GeolocationPosition {
    return { coords: { latitude, longitude, accuracy: 12, altitude: null, altitudeAccuracy: null, heading: null, speed: null, toJSON: () => ({}) }, timestamp: 1000, toJSON: () => ({}) };
  }
  it('requests no location until the user starts it', () => {
    renderHook(() => useLiveLocation()); expect(watchPosition).not.toHaveBeenCalled();
  });
  it('continuously accepts new coordinates', () => {
    const { result } = renderHook(() => useLiveLocation());
    act(() => result.current.start());
    expect(watchPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
    act(() => success?.(reading(51.5395, -0.1440)));
    expect(result.current.position?.latitude).toBe(51.5395);
    act(() => success?.(reading(51.5401, -0.1452)));
    expect(result.current.position).toMatchObject({ latitude: 51.5401, longitude: -0.1452, accuracy: 12 });
  });
  it('stops watching and removes coordinates on Stop', () => {
    const { result } = renderHook(() => useLiveLocation()); act(() => result.current.start());
    act(() => success?.(reading(51.5395, -0.1440))); act(() => result.current.stop());
    expect(clearWatch).toHaveBeenCalledWith(42); expect(result.current.position).toBeNull(); expect(result.current.tracking).toBe(false);
    act(() => success?.(reading(52, 1))); expect(result.current.position).toBeNull();
  });
  it('cleans up the watch on unmount', () => {
    const { result, unmount } = renderHook(() => useLiveLocation()); act(() => result.current.start()); unmount(); expect(clearWatch).toHaveBeenCalledWith(42);
  });
  it('ends tracking after permission denial', () => {
    const { result } = renderHook(() => useLiveLocation()); act(() => result.current.start());
    act(() => failure?.({ code: 1, message: 'Denied', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }));
    expect(result.current.tracking).toBe(false); expect(result.current.position).toBeNull(); expect(clearWatch).toHaveBeenCalledWith(42);
  });
});