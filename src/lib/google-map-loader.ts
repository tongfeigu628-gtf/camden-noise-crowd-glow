let loading: Promise<typeof google.maps> | undefined;
export function loadGoogleMaps(): Promise<typeof google.maps> {
 if(typeof google !== 'undefined' && google.maps?.Map) return Promise.resolve(google.maps);
 if(loading) return loading;
 loading = new Promise((resolve,reject) => {
  const key=import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY'];
  const channel=import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID'];
  if(!key) {reject(new Error('Google Maps is not connected.'));return;}
  const host=window as unknown as {camdenGoogleMapsReady?: () => void};
  host.camdenGoogleMapsReady=() => {delete host.camdenGoogleMapsReady;resolve(google.maps);};
  const script=document.createElement('script');
  script.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=camdenGoogleMapsReady&channel=${encodeURIComponent(channel ?? '')}&language=en&region=GB`;
  script.async=true;script.defer=true;
  script.onerror=() => {loading=undefined;reject(new Error('Unable to load Google Maps.'));};
  document.head.append(script);
 });
 return loading;
}
// Convert shared OKLCH design tokens for the Maps styling API (hex required).
export function googleTokenColor(token:string): string {
 const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;
 const ctx=canvas.getContext('2d');
 if(!ctx) return '';
 ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue(token).trim();ctx.fillRect(0,0,1,1);
 const pixels=ctx.getImageData(0,0,1,1).data;
 return `#${[pixels[0],pixels[1],pixels[2]].map(value=>(value ?? 0).toString(16).padStart(2,'0')).join('')}`;
}
