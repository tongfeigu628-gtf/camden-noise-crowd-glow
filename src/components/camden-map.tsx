import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LocateFixed, Pause, Play, RotateCcw, MapPin, Minus, Plus, Navigation, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { intensity, type Place, type ViewMode } from '@/lib/camden-data';
import { loadGoogleMaps, googleTokenColor } from '@/lib/google-map-loader';
import { useLiveLocation } from '@/hooks/use-live-location';
import { isPlaceCalmForYou, HIDDEN_NOISE_WARNING, type ResidentSignals } from '@/lib/comfort';
import { glowPixels, haloRadius, legendItems, markerSize, noiseTone } from '@/lib/noise-scale';
import { clockLabel, noiseAtHour, timelapseHourAt, TIMELAPSE_MS } from '@/lib/day-timelapse';

type Props={mode:ViewMode;selected:string;onSelect:(id:string)=>void;flyTo:string|null;locations:Place[];pulse:{location:string;token:number}|null;comfortThreshold:number;hidden?:string[];signals?:ResidentSignals;locateRequest?:number};
type Glow={place:Place;element:HTMLButtonElement;overlay:google.maps.OverlayView;halo:HTMLDivElement;radius:number};
export default function CamdenMap({mode,selected,onSelect,flyTo,locations,pulse,comfortThreshold,hidden=[],signals={},locateRequest=0}:Props) {
 const hiddenKey=hidden.join(',');
 const container=useRef<HTMLDivElement>(null);const map=useRef<google.maps.Map|null>(null);const sdk=useRef<typeof google.maps|null>(null);const glows=useRef<Glow[]>([]);const select=useRef(onSelect);select.current=onSelect;
 const [ready,setReady]=useState(false);const [legendOpen,setLegendOpen]=useState(true);const [tipOpen,setTipOpen]=useState(false);
 // Play the day: elapsed ms of the 10 s timelapse; null = showing live values.
 const [elapsed,setElapsed]=useState<number|null>(null);const [playing,setPlaying]=useState(false);
 const lapseHour=elapsed===null?null:timelapseHourAt(elapsed);
 useEffect(()=>{if(!playing)return;let raf=0;let last=performance.now();const tick=(t:number)=>{const dt=t-last;last=t;setElapsed(e=>{const next=(e??0)+dt;if(next>=TIMELAPSE_MS){setPlaying(false);return TIMELAPSE_MS;}return next;});raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[playing]);
 const playDay=()=>{if(playing){setPlaying(false);return;}if(elapsed===null||elapsed>=TIMELAPSE_MS)setElapsed(0);setPlaying(true);};const [failed,setFailed]=useState(false);
 const location=useLiveLocation();
 const [locNote,setLocNote]=useState<string|null>(null);
 const { start: startLocation } = location;
 useEffect(()=>{if(locateRequest>0){setLocNote(null);startLocation();}},[locateRequest,startLocation]);
 // Denied/unavailable after a request: fall back to Camden Town with a small note.
 useEffect(()=>{if(locateRequest>0&&!location.tracking&&!location.position&&location.message&&location.message!=='Location sharing stopped.'){map.current?.panTo({lat:51.5395,lng:-0.1440});map.current?.setZoom(15);setLocNote('Location off. Showing Camden Town.');}},[locateRequest,location.tracking,location.position,location.message]);
 const userMarker=useRef<google.maps.Marker|null>(null);
 const accuracyCircle=useRef<google.maps.Circle|null>(null);
 useEffect(()=>{
  const maps=sdk.current;const instance=map.current;
  if(!ready||!maps||!instance||!location.position)return;
  const point={lat:location.position.latitude,lng:location.position.longitude};
  const color=googleTokenColor('--location');
  const marker=new maps.Marker({map:instance,position:point,title:'Your current location',zIndex:1000,icon:{path:maps.SymbolPath.CIRCLE,scale:8,fillColor:color,fillOpacity:1,strokeColor:googleTokenColor('--foreground'),strokeWeight:3}});
  const circle=new maps.Circle({map:instance,center:point,radius:location.position.accuracy,fillColor:color,fillOpacity:0.12,strokeColor:color,strokeOpacity:0.4,strokeWeight:1,clickable:false});
  userMarker.current=marker;accuracyCircle.current=circle;
  instance.panTo(point);
  if((instance.getZoom()??0)<15)instance.setZoom(16);
  return()=>{marker.setMap(null);circle.setMap(null);userMarker.current=null;accuracyCircle.current=null;};
 },[ready,location.position]);
 useEffect(()=>{let disposed=false;void loadGoogleMaps().then(maps=>{if(disposed||!container.current)return;sdk.current=maps;
  // A single raster renderer preserves our JSON dark style on every device.
  // LIGHT selects the styleable base; the shared styles below make it dark.
  map.current=new maps.Map(container.current,{center:{lat:51.5395,lng:-0.1440},zoom:15,renderingType:maps.RenderingType.RASTER,colorScheme:maps.ColorScheme.LIGHT,mapTypeId:maps.MapTypeId.ROADMAP,disableDefaultUI:true,clickableIcons:false,gestureHandling:'greedy',styles:[
   {elementType:'geometry',stylers:[{color:googleTokenColor('--map-surface')}]},
   {elementType:'labels.text.fill',stylers:[{color:googleTokenColor('--muted-foreground')}]},
   {elementType:'labels.text.stroke',stylers:[{color:googleTokenColor('--map-surface')}]},
   {featureType:'road',elementType:'geometry',stylers:[{color:googleTokenColor('--map-road')}]},
   {featureType:'water',elementType:'geometry',stylers:[{color:googleTokenColor('--map-water')}]},
   {featureType:'poi',stylers:[{visibility:'off'}]},
  ]});setReady(true);
 }).catch(()=>{if(!disposed)setFailed(true);});return()=>{disposed=true;glows.current.forEach(glow=>{glow.overlay.setMap(null);});glows.current=[];if(map.current&&sdk.current)sdk.current.event.clearInstanceListeners(map.current);map.current=null;};},[]);
 useEffect(()=>{
  const currentSdk=sdk.current;const currentMap=map.current;if(!ready||!currentSdk||!currentMap)return;
  const maps=currentSdk;const instance=currentMap;
  glows.current.forEach(glow=>{glow.overlay.setMap(null);});
  class PlaceGlow extends maps.OverlayView {
   place:Place;element:HTMLButtonElement;label:HTMLDivElement|null;halo:HTMLDivElement;radius=50;
   constructor(place:Place,element:HTMLButtonElement,label:HTMLDivElement|null,halo:HTMLDivElement){super();this.place=place;this.element=element;this.label=label;this.halo=halo;}
   override onAdd(){this.getPanes()?.overlayLayer.append(this.halo);this.getPanes()?.overlayMouseTarget.append(this.element);if(this.label)this.getPanes()?.floatPane.append(this.label);}
   override draw(){const ll=new maps.LatLng(this.place.coordinates[1],this.place.coordinates[0]);const point=this.getProjection()?.fromLatLngToDivPixel(ll);if(!point)return;this.element.style.left=`${point.x}px`;this.element.style.top=`${point.y}px`;
    const g=glowPixels(this.radius,this.place.coordinates[1],instance.getZoom()??15);this.halo.style.left=`${point.x}px`;this.halo.style.top=`${point.y}px`;this.halo.style.setProperty('--glow',`${g.size}px`);this.halo.style.setProperty('--glow-alpha',String(g.opacity));
    if(this.label){
    // Keep the tooltip fully inside the map and clear of the corner cards.
    const div=instance.getDiv();const w=this.label.offsetWidth;const h=this.label.offsetHeight;const viewport=this.getProjection()?.fromLatLngToContainerPixel(ll);const x=viewport?.x ?? 0;const y=viewport?.y ?? 0;
    const minX=w/2+12;const maxX=div.clientWidth-w/2-76;const cx=Math.max(minX,Math.min(Math.max(minX,maxX),x));
    const below=y-h-18<84;this.label.dataset['side']=below?'below':'above';
    this.label.style.left=`${point.x+cx-x}px`;this.label.style.top=below?`${point.y+16}px`:`${point.y-16}px`;}}
   override onRemove(){this.element.remove();this.halo.remove();this.label?.remove();}
  }
  glows.current=locations.map(place=>{
   const isHidden=mode==='noise'&&hiddenKey.split(',').includes(place.id);const calmOk=isPlaceCalmForYou(place,comfortThreshold,signals);const tone=noiseTone(place.noise,calmOk?comfortThreshold:0,isHidden);
   const element=document.createElement('button');element.className='noise-marker google-glow';element.setAttribute('aria-label',`Select ${place.name}${isHidden?' (hidden noise)':''}`);element.setAttribute('aria-pressed',String(place.id===selected));element.dataset['place']=place.id;element.dataset['intensity']=intensity(place,mode);element.dataset['selected']=String(place.id===selected);element.dataset['tone']=tone;element.addEventListener('click',()=>select.current(place.id));maps.OverlayView.preventMapHitsAndGesturesFrom(element);
   element.dataset['comfort']=calmOk?'calm':'outside';
   if(isHidden)element.dataset['hidden']='true';
   element.style.setProperty('--size',`${markerSize(mode==='noise'?place.noise:45+place.crowds*0.4)}px`);
   let label:HTMLDivElement|null=null;
   if(place.id===selected){label=document.createElement('div');label.className='place-label google-place-label';label.setAttribute('role','tooltip');label.dataset['comfort']=element.dataset['comfort'];const name=document.createElement('strong');name.textContent=place.name;const value=document.createElement('span');value.textContent=mode==='noise'?`${place.noise} dB`:`${place.crowds}% busy`;label.append(name,value);if(isHidden||signals[place.id]?.hidden){const warn=document.createElement('span');warn.className='hidden-warning';warn.textContent=HIDDEN_NOISE_WARNING;label.append(warn);}else if(calmOk){const tag=document.createElement('span');tag.className='calm-tag';tag.textContent='Calm for you';label.append(tag);}}
   const halo=document.createElement('div');halo.className='noise-glow';halo.dataset['tone']=tone;
   const overlay=new PlaceGlow(place,element,label,halo);overlay.radius=haloRadius(mode==='noise'?place.noise:45+place.crowds*0.4);overlay.setMap(instance);
   return {place,element,overlay,halo,radius:overlay.radius};
  });
  return()=>{glows.current.forEach(glow=>{glow.overlay.setMap(null);});glows.current=[];};
 },[ready,locations,mode,selected,comfortThreshold,hiddenKey,signals]);
 useEffect(()=>{glows.current.forEach(({place,element})=>{const isHidden=element.dataset['hidden']==='true';const db=lapseHour===null?place.noise:noiseAtHour(place,lapseHour);element.dataset['tone']=noiseTone(db,lapseHour!==null||isPlaceCalmForYou(place,comfortThreshold,signals)?comfortThreshold:0,isHidden&&lapseHour===null);const sized=mode==='noise'||lapseHour!==null?db:45+place.crowds*0.4;element.style.setProperty('--size',`${markerSize(sized)}px`);const glow=glows.current.find(g=>g.element===element);if(glow){glow.radius=haloRadius(sized);glow.halo.dataset['tone']=element.dataset['tone'];const o=glow.overlay as google.maps.OverlayView&{radius:number};o.radius=glow.radius;o.draw();}});},[lapseHour,ready,locations,mode,selected,comfortThreshold,hiddenKey,signals]);
 useEffect(()=>{const place=locations.find(item=>item.id===flyTo);if(!ready||!place)return;map.current?.panTo({lat:place.coordinates[1],lng:place.coordinates[0]});map.current?.setZoom(16);},[flyTo,ready]);
 useEffect(()=>{if(!pulse)return;const glow=glows.current.find(item=>item.place.id===pulse.location);if(!glow)return;glow.element.classList.remove('report-pulse');void glow.element.offsetWidth;glow.element.classList.add('report-pulse');const timer=setTimeout(()=>glow.element.classList.remove('report-pulse'),2400);return()=>clearTimeout(timer);},[pulse,locations]);
 return <section className="map-region" aria-label="Camden noise and crowding map"><div ref={container} className="map-canvas" />
  {locNote&&<p className="map-location-note" role="status">{locNote}</p>}
  <div className="map-heading"><MapPin size={17}/><div><strong>CAMDEN TOWN</strong><span>LONDON · NW1</span></div></div>
  <div className="map-tools"><Button variant="ghost" size="icon" aria-label="Zoom in" title="Zoom in" onClick={()=>map.current?.setZoom((map.current.getZoom()??15)+1)}><Plus/></Button><Button variant="ghost" size="icon" aria-label="Zoom out" title="Zoom out" onClick={()=>map.current?.setZoom((map.current.getZoom()??15)-1)}><Minus/></Button><div className="tool-divider"/><Button variant="ghost" size="icon" aria-label="Reset map to Camden" title="Reset map to Camden" onClick={()=>{map.current?.panTo({lat:51.5395,lng:-0.1440});map.current?.setZoom(15);}}><LocateFixed/></Button>
   <div className="tool-tip-wrap" data-open={tipOpen} onMouseEnter={()=>setTipOpen(true)} onMouseLeave={()=>setTipOpen(false)}>
    <Button variant={location.tracking?'default':'ghost'} size="icon" className="location-tool" aria-label={location.tracking?'Stop live location':'Show my live location'} aria-pressed={location.tracking} aria-describedby="live-location-tip" onFocus={()=>setTipOpen(true)} onBlur={()=>setTipOpen(false)} onClick={()=>{setTipOpen(true);if(location.tracking)location.stop();else location.start();}}>{location.tracking?<Square/>:<Navigation/>}</Button>
    <div id="live-location-tip" role="tooltip" className="tool-tip">{location.position?<><strong>Your location · ±{Math.round(location.position.accuracy)} m</strong><span>Private to this device. Not uploaded.</span></>:<><strong>{location.tracking?'Finding your location…':'Live location'}</strong><span>{location.message||'Private to this device. Not uploaded.'}</span></>}</div>
   </div>
  </div>
  <div className="timelapse-control">
   <Button variant="ghost" size="sm" onClick={playDay} aria-label={playing?'Pause the day':elapsed!==null&&elapsed>=TIMELAPSE_MS?'Replay the day':'Play the day'}>{playing?<Pause/>:elapsed!==null&&elapsed>=TIMELAPSE_MS?<RotateCcw/>:<Play/>}{playing?'Pause':elapsed!==null&&elapsed>=TIMELAPSE_MS?'Replay':elapsed!==null?'Resume':'Play the day'}</Button>
   {elapsed!==null&&<><span className="timelapse-track" aria-hidden="true"><i style={{transform:`scaleX(${elapsed/TIMELAPSE_MS})`}}/></span><Button variant="ghost" size="sm" aria-label="Back to live values" onClick={()=>{setPlaying(false);setElapsed(null);}}>Live</Button></>}
  </div>
  {lapseHour!==null&&<div className="timelapse-clock" aria-live="off"><strong>{clockLabel(lapseHour)}</strong><span>Typical Saturday · sample</span></div>}
  <div className="map-legend" data-open={legendOpen}>
   <button type="button" className="legend-toggle" aria-expanded={legendOpen} aria-controls="map-legend-items" onClick={()=>setLegendOpen(v=>!v)}><span>Legend</span><ChevronDown size={12}/></button>
   {legendOpen&&<ul id="map-legend-items" aria-label="Noise colours (dB)">{legendItems(comfortThreshold).filter(i=>mode==='noise'||i.tone!=='hidden').map(i=><li key={i.tone} title={i.tone==='hidden'?'Hidden noise: not loud on the meter, but residents are suffering':i.tone==='calm'?'Under your comfort level':undefined}><i data-tone={i.tone}/>{i.label}</li>)}</ul>}
  </div>
  <div className="map-status" role="status">{failed?'Google Maps unavailable. Check your connection.':!ready?'Loading Google Maps…':`${locations.length} LOCATIONS · LIVE + SAMPLE DATA`}</div>
 </section>;
}
