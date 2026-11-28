import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import TopNav from "@/components/top-nav";
import MeasurementPanel, { type MeasurementHandle } from "@/components/measurement-panel";
import { useComfortLevel } from "@/hooks/use-comfort-level";
import { useLiveReports } from "@/hooks/use-live-reports";
import { liveQuery } from "@/lib/live-query";

export const Route = createFileRoute("/measure")({
  loader: ({ context }) => context.queryClient.ensureQueryData(liveQuery),
  head: () => ({ meta: [
    { title: "Measure noise — QuietCast" },
    { name: "description", content: "Measure the noise around you with your phone and add it to QuietCast, the noise forecast for Camden." },
    { property: "og:title", content: "Measure noise — QuietCast" },
    { property: "og:description", content: "Measure the noise around you and add it to the live Camden map." },
  ] }),
  component: MeasurePage,
});

function MeasurePage() {
  const { setThreshold } = useComfortLevel();
  const { data } = useLiveReports();
  const measurement = useRef<MeasurementHandle | null>(null);
  const count = data.summary.reduce((sum, row) => sum + Number(row.report_count), 0);
  return <>
    <TopNav current="measure" />
    <main className="measure-page view-fade">
      <header className="measure-intro">
        <p className="eyebrow"><span className="eyebrow-dot" />CAMDEN NOISE MAP</p>
        <h1>Measure the noise around you</h1>
        <p className="subtitle">Tap the button, hold your phone up for a few seconds, then report. No login, no recordings.</p>
      </header>
      <MeasurementPanel ref={measurement} buttonLabel="Measure & report" onComfortLimit={setThreshold} onReported={() => undefined} />
      <p className="live-counter" role="status">Live reports: <strong>{count}</strong> in the last 10 minutes</p>
      <Link to="/" className="link-button">See the live map and forecast</Link>
    </main>
  </>;
}
