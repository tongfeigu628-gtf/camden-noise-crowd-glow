import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { AudioLines, Info, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import CamdenMap from "@/components/camden-map";
import { crowdLabel, noiseLabel, type ViewMode } from "@/lib/camden-data";
import MeasurementPanel, { type MeasurementHandle } from "@/components/measurement-panel";
import DemoActions from "@/components/demo-actions";
import CouncilView from "@/components/council-view";
import { useLiveReports } from "@/hooks/use-live-reports";
import { livePlaces, reportLocations, venue } from "@/lib/live-data";
import { liveQuery } from "@/lib/live-query";
import NoiseTimeline from "@/components/noise-timeline";
import ComfortControl from "@/components/comfort-control";
import { useComfortLevel } from "@/hooks/use-comfort-level";
import { calmPlaceCount, isCalmForYou } from "@/lib/comfort";
import PlaceDetails from "@/components/place-details";
import ForecastView from "@/components/forecast-view";
import { CloudSun } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import HomeForecast from "@/components/home-forecast";
import { Home as HomeIcon } from "lucide-react";
import { allFeedback, hiddenNoisePlaces } from "@/lib/resident-feedback";
import { DualFigures } from "@/components/resident-feedback";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(liveQuery),
  head: () => ({ meta: [
    { title: "Camden Noise Map — loudest & busiest streets" },
    { name: "description", content: "Measure and share Camden noise, explore live hotspots, and follow minute-by-minute noise history." },
    { property: "og:title", content: "Camden Noise Map — loudest & busiest streets" },
    { property: "og:description", content: "Explore live noise reports and minute-by-minute noise history across Camden Town." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  const [mode, setMode] = useState<ViewMode>("noise");
  const [selected, setSelected] = useState("ballroom");
  const [flyTo, setFlyTo] = useState<string | null>(null);
  const [council, setCouncil] = useState(false);
  const [forecast, setForecast] = useState(false);
  const [detailPlace, setDetailPlace] = useState<string | null>(null);
  const [home, setHome] = useState(true);
  const [evidenceStreet, setEvidenceStreet] = useState<string | undefined>(undefined);
  const { data, status, pulse } = useLiveReports();
  const { threshold, setThreshold } = useComfortLevel();
  const measurement = useRef<MeasurementHandle | null>(null);
  const ranked = livePlaces(data, mode);
  const calmCount = calmPlaceCount(ranked, threshold);
  const fetchedAt = data.fetchedAt ?? 0;
  const feedback = useMemo(() => allFeedback(data, fetchedAt), [data, fetchedAt]);
  const hidden = useMemo(() => hiddenNoisePlaces(reportLocations, data, fetchedAt), [data, fetchedAt]);
  const count = data.summary.reduce((sum, row) => sum + Number(row.report_count), 0);
  const openView = (next: "noise" | "crowds" | "council" | "forecast") => { setHome(false); setCouncil(next === "council"); setForecast(next === "forecast"); if (next === "noise" || next === "crowds") setMode(next); };
  const current = home ? "home" : council ? "council" : forecast ? "forecast" : mode;
  const tab = (id: string, label: ReactNode, go: () => void) => <Button key={id} variant={current === id ? "default" : "ghost"} aria-pressed={current === id} className="view-button" onClick={go}>{label}</Button>;
  const topNav = <nav className="top-nav" aria-label="Views">
    {tab("home", <><HomeIcon />Home</>, () => setHome(true))}
    {tab("noise", <><AudioLines />Noise</>, () => openView("noise"))}
    {tab("crowds", <><Users />Crowds</>, () => openView("crowds"))}
    {tab("council", <>For the council</>, () => openView("council"))}
    {tab("forecast", <><CloudSun />All places</>, () => openView("forecast"))}
  </nav>;
  const details = detailPlace && <PlaceDetails key={detailPlace} place={reportLocations.find(place => place.id === detailPlace) ?? venue} threshold={threshold} measured={ranked.find(p => p.id === detailPlace)?.noise ?? (reportLocations.find(p => p.id === detailPlace)?.noise ?? 0)} feedback={feedback} hidden={hidden.has(detailPlace)} now={fetchedAt} onClose={() => setDetailPlace(null)} />;
  if (home) return <>{topNav}<main className="home-page">
    <header className="home-header">
      <div className="eyebrow"><span className="eyebrow-dot" />CAMDEN NOISE · {status.toUpperCase()}</div>
      <DemoActions />
    </header>
    
    <div className="home-grid">
      <ClientOnly fallback={<section className="home-forecast" aria-busy="true" />}><HomeForecast locations={livePlaces(data, "noise")} threshold={threshold} onMeasure={() => measurement.current?.startMeasurement()} onEvidence={id => { setEvidenceStreet(id); openView("council"); }} onOpenPlace={setDetailPlace} /></ClientOnly>
      <aside className="home-side">
        <MeasurementPanel ref={measurement} buttonLabel="Measure & report" onComfortLimit={setThreshold} onReported={id => setSelected(id)} />
        <ComfortControl threshold={threshold} count={calmCount} onChange={setThreshold} onMeasure={() => measurement.current?.startComfortMeasurement()} />
        <div className="live-counter" role="status">Live reports: <strong>{count}</strong> in the last 10 minutes</div>
      </aside>
    </div>
    {details}
  </main></>;
  function selectFromMap(id: string) {
    setSelected(id);
    setDetailPlace(id);
    document.getElementById(`row-${id}`)?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <>{topNav}<main className={`camden-app live-app${council ? " council-active" : ""}${forecast ? " forecast-active" : ""}`}>
    <aside className="sidebar" aria-label="Ranked Camden locations">
      <header className="sidebar-header">
        <div className="eyebrow"><span className="eyebrow-dot" />CAMDEN · {status.toUpperCase()}</div>
        <DemoActions />
        <h1>Where Camden<br />gets loud</h1>
        <p className="subtitle">Hotspots of noise and crowding affecting residents.</p>
      </header>
      <ComfortControl threshold={threshold} count={calmCount} onChange={setThreshold} onMeasure={() => measurement.current?.startComfortMeasurement()} />
      <MeasurementPanel ref={measurement} onComfortLimit={setThreshold} onReported={id => { setSelected(id); setFlyTo(id); }} />
      <div className="live-counter" role="status">Live reports: <strong>{count}</strong> in the last 10 minutes</div>
      {!council && !forecast && mode === "noise" && <ClientOnly fallback={<div className="noise-timeline timeline-pending" aria-busy="true" />}><NoiseTimeline key={selected} place={reportLocations.find(place => place.id === selected) ?? venue} reports={data.reports ?? []} fetchedAt={data.fetchedAt ?? 0} /></ClientOnly>}
      <div className="list-heading"><span>{mode === "noise" ? "LOUDEST LOCATIONS" : "BUSIEST LOCATIONS"}</span><span>{mode === "noise" ? "AVG. dB" : "BUSY %"}</span></div>
      <div className="ranked-list">
        {ranked.map((place, index) => <Button key={place.id} id={`row-${place.id}`} className="location-row" variant="ghost" data-selected={place.id === selected} data-comfort={isCalmForYou(place.noise, threshold) ? "calm" : "outside"} aria-pressed={place.id === selected} onClick={() => { setSelected(place.id); setFlyTo(place.id); setDetailPlace(place.id); }}>
          <span className="rank">{String(index + 1).padStart(2, "0")}</span>
          <span><span className="location-name">{place.name}</span><span className="location-detail">{place.type} · {mode === "noise" ? noiseLabel(place.noise) : crowdLabel(place.crowds)} · {mode === "noise" && data.summary.some(row => row.location === place.id) ? "Live" : "Sample"}</span>{hidden.has(place.id) && <span className="hidden-tag">Hidden noise</span>}{mode === "noise" && <DualFigures compact measured={place.noise} items={feedback} location={place.id} />}{isCalmForYou(place.noise, threshold) && <span className="calm-tag">Calm for you</span>}</span>
          <span className="location-value">{mode === "noise" ? place.noise : place.crowds}<span className="location-unit">{mode === "noise" ? " dB" : "% busy"}</span></span>
        </Button>)}
      </div>
      <footer className="sidebar-footer"><Info size={12} /><span>{mode === "noise" ? <>Live 10-minute averages; sample data elsewhere. Phone readings are approximate and miss most low-frequency sound.</> : "Crowding values are sample data."}<br /><a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noreferrer">Google Maps terms</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google privacy</a></span></footer>
    </aside>
    <CamdenMap mode={mode} selected={selected} onSelect={selectFromMap} flyTo={flyTo} locations={ranked} pulse={pulse} comfortThreshold={threshold} hidden={[...hidden]} />
    {council && <CouncilView live={data.summary} hidden={hidden} feedback={feedback} initialStreet={evidenceStreet} />}
    {forecast && <ClientOnly fallback={<section className="forecast-view" aria-busy="true" />}><ForecastView locations={livePlaces(data, "noise")} threshold={threshold} selected={selected} onSelect={setSelected} feedback={feedback} /></ClientOnly>}
    {details}
  </main></>;
}
