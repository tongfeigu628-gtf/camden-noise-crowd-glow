import { useEffect, useRef, useState } from "react";
import { LocateFixed, MapPin, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { intensity, places, type ViewMode } from "@/lib/camden-data";
import type { Map as MapInstance, Marker } from "maplibre-gl";

type Props = { mode: ViewMode; selected: string; onSelect: (id: string) => void; flyTo: string | null };
export default function CamdenMap({ mode, selected, onSelect, flyTo }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapInstance | null>(null);
  const markers = useRef<{ id: string; element: HTMLButtonElement; marker: Marker }[]>([]);
  const label = useRef<Marker | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    async function initialize() {
      const [sdk, worker] = await Promise.all([import("maplibre-gl"), import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url")]);
      if (disposed || !container.current) return;
      sdk.setWorkerUrl(worker.default);
      const instance = new sdk.Map({ container: container.current, style: "https://tiles.openfreemap.org/styles/dark", center: [-0.1440, 51.5395], zoom: 14.8, attributionControl: { compact: true } });
      map.current = instance;
      instance.on("load", () => { if (!disposed) setReady(true); });
      instance.on("error", () => { if (!disposed && !instance.isStyleLoaded()) setFailed(true); });
      markers.current = places.map((place) => {
        const element = document.createElement("button");
        element.className = "heat-marker";
        element.setAttribute("aria-label", `Select ${place.name}`);
        element.dataset['place'] = place.id;
        element.addEventListener("click", () => select.current(place.id));
        const dot = document.createElement("span"); dot.className = "heat-dot"; element.append(dot);
        return { id: place.id, element, marker: new sdk.Marker({ element }).setLngLat(place.coordinates).addTo(instance) };
      });
      const element = document.createElement("div"); element.className = "place-label";
      label.current = new sdk.Marker({ element, anchor: "bottom", offset: [0, -23] }).setLngLat([-0.1430, 51.5395]).addTo(instance);
      if (!disposed) setReady(true);
    }
    void initialize().catch(() => { if (!disposed) setFailed(true); });
    return () => { disposed = true; map.current?.remove(); map.current = null; markers.current = []; label.current = null; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    for (const marker of markers.current) {
      const place = places.find((item) => item.id === marker.id);
      if (!place) continue;
      marker.element.dataset['intensity'] = intensity(place, mode);
      marker.element.dataset['selected'] = String(place.id === selected);
      marker.element.setAttribute("aria-pressed", String(place.id === selected));
    }
    const place = places.find((item) => item.id === selected);
    if (!place || !label.current) return;
    label.current.setLngLat(place.coordinates);
    const element = label.current.getElement();
    element.replaceChildren();
    const name = document.createElement("strong"); name.textContent = place.name;
    const value = document.createElement("span"); value.textContent = mode === "noise" ? `${place.noise} dB` : `${place.crowds}% busy`;
    element.append(name, value);
    const instance = map.current;
    if (!instance) return;
    function keepLabelInView() {
      if (!instance || !place || !label.current) return;
      const point = instance.project(place.coordinates);
      const halfWidth = label.current.getElement().offsetWidth / 2;
      const width = instance.getContainer().clientWidth;
      const clampedX = Math.max(halfWidth + 12, Math.min(width - halfWidth - 12, point.x));
      label.current.setOffset([clampedX - point.x, -23]);
    }
    keepLabelInView();
    instance.on("move", keepLabelInView);
    instance.on("resize", keepLabelInView);
    return () => { instance.off("move", keepLabelInView); instance.off("resize", keepLabelInView); };
  }, [mode, selected, ready]);

  useEffect(() => {
    const place = places.find((item) => item.id === flyTo);
    if (!place || !ready) return;
    map.current?.flyTo({ center: place.coordinates, zoom: 16, duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1100 });
  }, [flyTo, ready]);

  return <section className="map-region" aria-label="Camden noise and crowding map">
    <div ref={container} className="map-canvas" />
    <div className="map-heading"><MapPin size={17} strokeWidth={1.5} /><div><strong>CAMDEN TOWN</strong><span>LONDON · NW1</span></div></div>
    <div className="map-tools">
      <Button variant="ghost" size="icon" aria-label="Zoom in" title="Zoom in" onClick={() => map.current?.zoomIn()}><Plus /></Button>
      <Button variant="ghost" size="icon" aria-label="Zoom out" title="Zoom out" onClick={() => map.current?.zoomOut()}><Minus /></Button>
      <div className="tool-divider" />
      <Button variant="ghost" size="icon" aria-label="Reset map to Camden" title="Reset map to Camden" onClick={() => map.current?.flyTo({ center: [-0.1440, 51.5395], zoom: 14.8 })}><LocateFixed /></Button>
    </div>
    <div className="map-legend"><div className="legend-title">{mode === "noise" ? "Noise level" : "Crowding"}<span>{mode === "noise" ? "DECIBELS" : "BUSY %"}</span></div><div className="legend-scale" /><div className="legend-labels"><span>{mode === "noise" ? "60 dB" : "25%"}</span><span>{mode === "noise" ? "70 dB" : "60%"}</span><span>{mode === "noise" ? "80+ dB" : "95%"}</span></div></div>
    <div className="map-status" role="status">{failed && !ready ? "Map unavailable. Please check your connection." : !ready ? "Loading Camden…" : "12 LOCATIONS · SAMPLE DATA"}</div>
  </section>;
}