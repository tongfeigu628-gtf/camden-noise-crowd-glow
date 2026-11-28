import { useNearMe } from "@/hooks/use-near-me";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";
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
import { calmPlaceCount, isPlaceCalmForYou, HIDDEN_NOISE_WARNING } from "@/lib/comfort";
import PlaceDetails from "@/components/place-details";
import ForecastView from "@/components/forecast-view";
import { useMemo } from "react";
import { useResolvedTheme } from "@/hooks/use-theme";
import TopNav from "@/components/top-nav";
import HomeForecast from "@/components/home-forecast";
import { allFeedback, hiddenNoisePlaces, residentSignals } from "@/lib/resident-feedback";
import { DualFigures } from "@/components/resident-feedback";
import AreaChips from "@/components/area-chips";
import OutlookView from "@/components/outlook-view";
import { areaById } from "@/lib/areas";

type MainView = "noise" | "crowds" | "council" | "forecast" | "outlook";
export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(liveQuery),
  head: () => ({ meta: [
    { title: "QuietCast — The noise forecast for Camden" },
    { name: "description", content: "Measure and share Camden noise, explore live hotspots, and follow minute-by-minute noise history." },
    { property: "og:title", content: "QuietCast — The noise forecast for Camden" },
    { property: "og:description", content: "Explore live noise reports and minute-by-minute noise history across Camden Town." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  validateSearch: (search: Record<string, unknown>): { view?: MainView; area?: string; comfort?: "1" } => {
    const v = search["view"]; const a = search["area"];
    const area = { ...(typeof a === "string" && a && a !== "camden" ? { area: a } : {}), ...(search["comfort"] === "1" || search["comfort"] === 1 ? { comfort: "1" as const } : {}) };
    return v === "noise" || v === "crowds" || v === "council" || v === "forecast" || v === "outlook" ? { view: v, ...area } : area;
  },
  component: Index,
});

function Index() {
  const { view, area: areaId, comfort } = Route.useSearch();
  const area = areaById(areaId);
  const navigate = Route.useNavigate();
  const theme = useResolvedTheme();
  const home = !view; const outlook = view === "outlook"; const council = view === "council"; const forecast = view === "forecast";
  const mode: ViewMode = view === "crowds" ? "crowds" : "noise";
  const [selected, setSelected] = useState("ballroom");
  const [flyTo, setFlyTo] = useState<string | null>(null);
  const [detailPlace, setDetailPlace] = useState<string | null>(null);
  const [evidenceStreet, setEvidenceStreet] = useState<string | undefined>(undefined);
  const { data, status, pulse } = useLiveReports();
  const { threshold, setThreshold } = useComfortLevel();
  const measurement = useRef<MeasurementHandle | null>(null);
  const ranked = livePlaces(data, mode);
  const fetchedAt = data.fetchedAt ?? 0;
  const feedback = useMemo(() => allFeedback(data, fetchedAt), [data, fetchedAt]);
  const hidden = useMemo(() => hiddenNoisePlaces(reportLocations, data, fetchedAt), [data, fetchedAt]);
  const signals = useMemo(() => residentSignals(reportLocations, feedback, hidden), [feedback, hidden]);
  const calmCount = calmPlaceCount(ranked, threshold, signals);
  const count = data.summary.reduce((sum, row) => sum + Number(row.report_count), 0);
  const openView = (next: MainView) => { void navigate({ to: "/", search: { view: next } }); };
  const [locateToken, setLocateToken] = useState(0);
  const selectArea = (id: string) => { void navigate({ to: "/", search: { ...(view ? { view } : {}), ...(id !== "camden" ? { area: id } : {}) } }); };
  const nearMe = useNearMe(useCallback((id: string) => { selectArea(id); setLocateToken(t => t + 1); }, [view])); // eslint-disable-line react-hooks/exhaustive-deps
  // "Not sure? Measure where you are": map view, find the user, open the 3-second comfort sheet.
  useEffect(() => {
    if (comfort !== "1" || view !== "noise") return;
    measurement.current?.openComfortSheet(); setLocateToken(t => t + 1); requestAnimationFrame(() => document.querySelector(".map-region")?.scrollIntoView({ block: "start" }));
    void navigate({ to: "/", search: { view: "noise" }, replace: true });
  }, [comfort, view]); // eslint-disable-line react-hooks/exhaustive-deps
  const areaPlaces = area.id === "camden" ? ranked : area.places;
  const topNav = <TopNav current={home ? "home" : outlook ? "outlook" : council ? "council" : "map"} />;
  const brandHeader = <header className="home-header">
      <div className="brand"><h1>QuietCast</h1><p>The noise forecast for Camden</p></div>
      <div className="brand-side"><div className="eyebrow"><span className="eyebrow-dot" />{status.toUpperCase()}</div><DemoActions /></div>
    </header>;
  const chips = <AreaChips current={area.id} onSelect={selectArea} nearMe={nearMe} onNearMe={nearMe.locate} />;
  const details = detailPlace && <PlaceDetails key={detailPlace} place={reportLocations.find(place => place.id === detailPlace) ?? venue} threshold={threshold} measured={ranked.find(p => p.id === detailPlace)?.noise ?? (reportLocations.find(p => p.id === detailPlace)?.noise ?? 0)} feedback={feedback} hidden={hidden.has(detailPlace)} now={fetchedAt} onClose={() => setDetailPlace(null)} />;
  if (home) return <>{topNav}<main className="home-page view-fade">
    {brandHeader}
    {chips}
    <div className="home-grid">
      <ClientOnly fallback={<section className="home-forecast" aria-busy="true" />}><HomeForecast area={area} locations={livePlaces(data, "noise")} threshold={threshold} signals={signals} onEvidence={id => { setEvidenceStreet(id); openView("council"); }} onOpenPlace={setDetailPlace} /></ClientOnly>
      <aside className="home-side">
        <ComfortControl threshold={threshold} count={calmPlaceCount(areaPlaces, threshold, signals)} places={areaPlaces} signals={signals} feedback={feedback} onChange={setThreshold} onMeasure={() => void navigate({ to: "/", search: { view: "noise", comfort: "1" } })} />
        <div className="live-counter" role="status">Live reports: <strong>{count}</strong> in the last 10 minutes</div>
      </aside>
    </div>
    {details}
  </main></>;
  if (outlook) return <>{topNav}<main className="home-page view-fade">
    {brandHeader}
    {chips}
    <ClientOnly fallback={<section className="outlook-view" aria-busy="true" />}><OutlookView area={area} camdenPlaces={livePlaces(data, "noise")} threshold={threshold} /></ClientOnly>
  </main></>;
  function selectFromMap(id: string) {
    setSelected(id);
    setDetailPlace(id);
    document.getElementById(`row-${id}`)?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <>{topNav}<main key={view} className={`view-fade camden-app live-app${council ? " council-active" : ""}${forecast ? " forecast-active" : ""}`}>
    <aside className="sidebar" aria-label="Ranked Camden locations">
      <header className="sidebar-header">
        <div className="eyebrow"><span className="eyebrow-dot" />CAMDEN · {status.toUpperCase()}</div>
        <DemoActions />
        <h1>Where Camden<br />gets loud</h1>
        {!council && <div className="map-modes" role="group" aria-label="Map layer">{([["noise", "Noise"], ["crowds", "Crowds"], ["forecast", "All places"]] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => openView(id)}>{label}</button>)}</div>}
        <p className="subtitle">Hotspots of noise and crowding affecting residents.</p>
      </header>
      <ComfortControl threshold={threshold} count={calmCount} places={ranked} signals={signals} feedback={feedback} onChange={setThreshold} onMeasure={() => { measurement.current?.openComfortSheet(); setLocateToken(t => t + 1); requestAnimationFrame(() => document.querySelector(".map-region")?.scrollIntoView({ block: "start" })); }} />
      <MeasurementPanel ref={measurement} onComfortLimit={setThreshold} onReported={id => { setSelected(id); setFlyTo(id); }} />
      <div className="live-counter" role="status">Live reports: <strong>{count}</strong> in the last 10 minutes</div>
      {!council && !forecast && mode === "noise" && <ClientOnly fallback={<div className="noise-timeline timeline-pending" aria-busy="true" />}><NoiseTimeline key={selected} place={reportLocations.find(place => place.id === selected) ?? venue} reports={data.reports ?? []} fetchedAt={data.fetchedAt ?? 0} /></ClientOnly>}
      <div className="list-heading"><span>{mode === "noise" ? "LOUDEST LOCATIONS" : "BUSIEST LOCATIONS"}</span><span>{mode === "noise" ? "AVG. dB" : "BUSY %"}</span></div>
      <div className="ranked-list">
        {ranked.map((place, index) => <Button key={place.id} id={`row-${place.id}`} className="location-row" variant="ghost" data-selected={place.id === selected} data-comfort={isPlaceCalmForYou(place, threshold, signals) ? "calm" : "outside"} aria-pressed={place.id === selected} onClick={() => { setSelected(place.id); setFlyTo(place.id); setDetailPlace(place.id); }}>
          <span className="rank">{String(index + 1).padStart(2, "0")}</span>
          <span><span className="location-name">{place.name}</span><span className="location-detail">{place.type} · {mode === "noise" ? noiseLabel(place.noise) : crowdLabel(place.crowds)} · {mode === "noise" && data.summary.some(row => row.location === place.id) ? "Live" : "Sample"}</span>{hidden.has(place.id) && <span className="hidden-tag">Hidden noise</span>}{mode === "noise" && <DualFigures compact measured={place.noise} items={feedback} location={place.id} />}{hidden.has(place.id) ? <span className="hidden-warning">{HIDDEN_NOISE_WARNING}</span> : isPlaceCalmForYou(place, threshold, signals) && <span className="calm-tag">Calm for you</span>}</span>
          <span className="location-value">{mode === "noise" ? place.noise : place.crowds}<span className="location-unit">{mode === "noise" ? " dB" : "% busy"}</span></span>
        </Button>)}
      </div>
      <footer className="sidebar-footer"><Info size={12} /><span>{mode === "noise" ? <>Live 10-minute averages; sample data elsewhere. Phone readings are approximate and miss most low-frequency sound.</> : "Crowding values are sample data."}<br /><a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noreferrer">Google Maps terms</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google privacy</a></span></footer>
    </aside>
    <CamdenMap key={theme} mode={mode} selected={selected} onSelect={selectFromMap} flyTo={flyTo} locations={ranked} pulse={pulse} comfortThreshold={threshold} hidden={[...hidden]} signals={signals} locateRequest={locateToken} />
    {council && <CouncilView live={data.summary} hidden={hidden} feedback={feedback} initialStreet={evidenceStreet} />}
    {forecast && <ClientOnly fallback={<section className="forecast-view" aria-busy="true" />}><ForecastView locations={livePlaces(data, "noise")} threshold={threshold} selected={selected} onSelect={setSelected} feedback={feedback} /></ClientOnly>}
    {details}
  </main></>;
}
