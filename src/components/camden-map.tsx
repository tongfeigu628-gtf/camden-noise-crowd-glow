import { useEffect, useRef, useState } from 'react';
import { LocateFixed, MapPin, Minus, Plus, Navigation, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { intensity, type Place, type ViewMode } from '@/lib/camden-data';
import { loadGoogleMaps, googleTokenColor } from '@/lib/google-map-loader';
import { useLiveLocation } from '@/hooks/use-live-location';
import { isCalmForYou } from '@/lib/comfort';

type Props={mode:ViewMode;selected:string;onSelect:(id:string)=>void;flyTo:string|null;locations:Place[];pulse:{location:string;token:number}|null;comfortThreshold:number;hidden?:string[]};
type Glow={place:Place;element:HTMLButtonElement;overlay:google.maps.OverlayView};
export default function CamdenMap({mode,selected,onSelect,flyTo,locations,pulse,comfortThreshold,hidden=[]}:Props) {
 const hiddenKey=hidden.join(',');
 const container=useRef<HTMLDivElement>(null);const map=useRef<google.maps.Map|null>(null);const sdk=useRef<typeof google.maps|null>(null);const glows=useRef<Glow[]>([]);const select=useRef(onSelect);select.current=onSelect;
 const [ready,setReady]=useState(false);const [failed,setFailed]=useState(false);
 const location=useLiveLocation();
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
 }).catch(()=>{if(!disposed)setFailed(true);});return()=>{disposed=true;glows.current.forEach(glow=>glow.overlay.setMap(null));glows.current=[];if(map.current&&sdk.current)sdk.current.event.clearInstanceListeners(map.current);map.current=null;};},[]);
 useEffect(()=>{
  const currentSdk=sdk.current;const currentMap=map.current;if(!ready||!currentSdk||!currentMap)return;
  const maps=currentSdk;const instance=currentMap;
  glows.current.forEach(glow=>glow.overlay.setMap(null));
  class PlaceGlow extends maps.OverlayView {
   place:Place;element:HTMLButtonElement;label:HTMLDivElement|null;
   constructor(place:Place,element:HTMLButtonElement,label:HTMLDivElement|null){super();this.place=place;this.element=element;this.label=label;}
   override onAdd(){this.getPanes()?.overlayMouseTarget.append(this.element);if(this.label)this.getPanes()?.floatPane.append(this.label);}
   override draw(){const point=this.getProjection()?.fromLatLngToDivPixel(new maps.LatLng(this.place.coordinates[1],this.place.coordinates[0]));if(!point)return;this.element.style.left=`${point.x}px`;this.element.style.top=`${point.y}px`;if(this.label){const width=this.label.offsetWidth;const viewport=this.getProjection()?.fromLatLngToContainerPixel(new maps.LatLng(this.place.coordinates[1],this.place.coordinates[0]));const x=viewport?.x ?? 0;const clamped=Math.max(width/2+12,Math.min(instance.getDiv().clientWidth-width/2-12,x));this.label.style.left=`${point.x+clamped-x}px`;this.label.style.top=`${point.y-23}px`;}}
   override onRemove(){this.element.remove();this.label?.remove();}
  }
  glows.current=locations.map(place=>{
   const element=document.createElement('button');element.className='heat-marker google-glow';element.setAttribute('aria-label',`Select ${place.name}`);element.setAttribute('aria-pressed',String(place.id===selected));element.dataset['place']=place.id;element.dataset['intensity']=intensity(place,mode);element.dataset['selected']=String(place.id===selected);element.addEventListener('click',()=>select.current(place.id));maps.OverlayView.preventMapHitsAndGesturesFrom(element);
   element.dataset['comfort']=isCalmForYou(place.noise,comfortThreshold)?'calm':'outside';
   if(mode==='noise'&&hiddenKey.split(',').includes(place.id)){element.dataset['hidden']='true';element.setAttribute('aria-label',`Select ${place.name} (hidden noise)`);}
   const dot=document.createElement('span');dot.className='heat-dot';element.append(dot);
   let label:HTMLDivElement|null=null;
   if(place.id===selected){label=document.createElement('div');label.className='place-label google-place-label';label.dataset['comfort']=element.dataset['comfort'];const name=document.createElement('strong');name.textContent=place.name;const value=document.createElement('span');value.textContent=mode==='noise'?`${place.noise} dB`:`${place.crowds}% busy`;label.append(name,value);if(isCalmForYou(place.noise,comfortThreshold)){const tag=document.createElement('span');tag.className='calm-tag';tag.textContent='Calm for you';label.append(tag);}}
   const overlay=new PlaceGlow(place,element,label);overlay.setMap(instance);return {place,element,overlay};
  });
  return()=>{glows.current.forEach(glow=>glow.overlay.setMap(null));glows.current=[];};
 },[ready,locations,mode,selected,comfortThreshold,hiddenKey]);
 useEffect(()=>{const place=locations.find(item=>item.id===flyTo);if(!ready||!place)return;map.current?.panTo({lat:place.coordinates[1],lng:place.coordinates[0]});map.current?.setZoom(16);},[flyTo,ready]);
 useEffect(()=>{if(!pulse)return;const glow=glows.current.find(item=>item.place.id===pulse.location);if(!glow)return;glow.element.classList.remove('report-pulse');void glow.element.offsetWidth;glow.element.classList.add('report-pulse');const timer=setTimeout(()=>glow.element.classList.remove('report-pulse'),2400);return()=>clearTimeout(timer);},[pulse,locations]);
 return <section className="map-region" aria-label="Camden noise and crowding map"><div ref={container} className="map-canvas" />
  <div className="map-heading"><MapPin size={17}/><div><strong>CAMDEN TOWN</strong><span>LONDON · NW1</span></div></div>
  <div className="map-tools"><Button variant="ghost" size="icon" aria-label="Zoom in" title="Zoom in" onClick={()=>map.current?.setZoom((map.current.getZoom()??15)+1)}><Plus/></Button><Button variant="ghost" size="icon" aria-label="Zoom out" title="Zoom out" onClick={()=>map.current?.setZoom((map.current.getZoom()??15)-1)}><Minus/></Button><div className="tool-divider"/><Button variant="ghost" size="icon" aria-label="Reset map to Camden" title="Reset map to Camden" onClick={()=>{map.current?.panTo({lat:51.5395,lng:-0.1440});map.current?.setZoom(15);}}><LocateFixed/></Button></div>
  <div className="map-legend"><div className="legend-title">{mode==='noise'?'Noise level':'Crowding'}<span>{mode==='noise'?'DECIBELS':'BUSY %'}</span></div><div className="legend-scale"/><div className="legend-labels"><span>{mode==='noise'?'60 dB':'25%'}</span><span>{mode==='noise'?'70 dB':'60%'}</span><span>{mode==='noise'?'80+ dB':'95%'}</span></div>{mode==='noise'&&<div className="legend-hidden"><i/><span>Hidden noise: not loud on the meter, but residents are suffering</span></div>}</div>
  <div className="live-location-control">
   <Button variant={location.tracking?'default':'ghost'} aria-pressed={location.tracking} onClick={location.tracking?location.stop:location.start}>{location.tracking?<Square/>:<Navigation/>}{location.tracking?'Stop location':'Live location'}</Button>
   <div className="location-feedback" role="status">{location.position?<><strong>Your location · ±{Math.round(location.position.accuracy)} m</strong><span className="font-mono">{location.position.latitude.toFixed(5)}, {location.position.longitude.toFixed(5)}</span></>:location.message||'Private to this device. Not uploaded.'}</div>
  </div>
  <div className="map-status" role="status">{failed?'Google Maps unavailable. Check your connection.':!ready?'Loading Google Maps…':`${locations.length} LOCATIONS · LIVE + SAMPLE DATA`}</div>
 </section>;
}
