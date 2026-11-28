import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AudioLines, Info, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import CamdenMap from "@/components/camden-map";
import { crowdLabel, noiseLabel, rankedPlaces, type ViewMode } from "@/lib/camden-data";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Camden Noise Map — loudest & busiest streets" },
    { name: "description", content: "Explore Camden Town’s loudest and busiest streets with an interactive map of sample noise and crowding data." },
    { property: "og:title", content: "Camden Noise Map — loudest & busiest streets" },
    { property: "og:description", content: "Explore noise and crowding hotspots across Camden Town." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  const [mode, setMode] = useState<ViewMode>("noise");
  const [selected, setSelected] = useState("ballroom");
  const [flyTo, setFlyTo] = useState<string | null>(null);
  const ranked = rankedPlaces(mode);
  function selectFromMap(id: string) {
    setSelected(id);
    document.getElementById(`row-${id}`)?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <main className="camden-app">
    <aside className="sidebar" aria-label="Ranked Camden locations">
      <header className="sidebar-header">
        <div className="eyebrow"><span className="eyebrow-dot" />CAMDEN · SAMPLE DATA</div>
        <h1>Where Camden<br />gets loud</h1>
        <p className="subtitle">Hotspots of noise and crowding affecting residents.</p>
        <div className="view-switch" role="group" aria-label="Map view">
          <Button className="view-button" variant={mode === "noise" ? "default" : "ghost"} aria-pressed={mode === "noise"} onClick={() => setMode("noise")}><AudioLines />Noise</Button>
          <Button className="view-button" variant={mode === "crowds" ? "default" : "ghost"} aria-pressed={mode === "crowds"} onClick={() => setMode("crowds")}><Users />Crowds</Button>
        </div>
      </header>
      <div className="list-heading"><span>{mode === "noise" ? "LOUDEST LOCATIONS" : "BUSIEST LOCATIONS"}</span><span>{mode === "noise" ? "AVG. dB" : "BUSY %"}</span></div>
      <div className="ranked-list">
        {ranked.map((place, index) => <Button key={place.id} id={`row-${place.id}`} className="location-row" variant="ghost" data-selected={place.id === selected} aria-pressed={place.id === selected} onClick={() => { setSelected(place.id); setFlyTo(place.id); }}>
          <span className="rank">{String(index + 1).padStart(2, "0")}</span>
          <span><span className="location-name">{place.name}</span><span className="location-detail">{place.type} · {mode === "noise" ? noiseLabel(place.noise) : crowdLabel(place.crowds)}</span></span>
          <span className="location-value">{mode === "noise" ? place.noise : place.crowds}<span className="location-unit">{mode === "noise" ? " dB" : "% busy"}</span></span>
        </Button>)}
      </div>
      <footer className="sidebar-footer"><Info size={12} /><span>Sample data for demonstration.<br />{mode === "noise" ? "Average decibels per location." : "Estimated crowding per location."}</span></footer>
    </aside>
    <CamdenMap mode={mode} selected={selected} onSelect={selectFromMap} flyTo={flyTo} />
  </main>;
}
