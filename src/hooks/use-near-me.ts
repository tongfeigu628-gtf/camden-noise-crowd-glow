import { useCallback, useEffect, useState } from 'react';
import { nearestArea } from '@/lib/areas';
import type { LatLng } from '@/lib/nearby';

export type NearMe = { status: 'idle' | 'locating' | 'on' | 'denied'; areaId: string | null; note: string | null; position: LatLng | null };

/** One-off device location → nearest area. Never uploaded or stored. Auto-runs only if permission is already granted. */
export function useNearMe(onArea: (id: string) => void) {
  const [state, setState] = useState<NearMe>({ status: 'idle', areaId: null, note: null, position: null });
  const locate = useCallback(() => {
    if (!navigator.geolocation) { setState(s => ({ ...s, status: 'denied' })); return; }
    setState(s => ({ ...s, status: 'locating' }));
    navigator.geolocation.getCurrentPosition(pos => {
      const position = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      const r = nearestArea(position);
      setState({ status: 'on', areaId: r.area.id, position, note: r.far ? `You're ${r.kmFromCamden.toFixed(1)} km from Camden. Showing ${r.area.name}.` : null });
      onArea(r.area.id);
    }, () => setState(s => ({ ...s, status: 'denied' })), { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }, [onArea]);
  useEffect(() => {
    void navigator.permissions?.query({ name: 'geolocation' as PermissionName }).then(p => { if (p.state === 'granted') locate(); }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, locate };
}
