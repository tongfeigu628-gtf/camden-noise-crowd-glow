<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## App architecture
- Comfort-guided measurements reuse the microphone panel through a tap-synchronous imperative handle; freeze the reading before asking for a limit, and never submit comfort-only measurements.
- Guardian certificates are browser-only keepsakes: increment device counts only after confirmed inserts, keep names in transient component state, and pre-generate PNG blobs before save/share clicks to preserve phone user activation.
- Council evidence summaries reuse council classifications and the shared live query; label simulated history separately from the ten-minute anonymous submission count to avoid presenting samples as measured evidence.
- Keep typical hourly profiles and visiting-time calculations in a browser-safe module, separate from live readings; map and list selections open the same detail panel using shared comfort classification.
- Keep comfort classification shared between the map, list, and counter; hydrate the device-only preference in an effect and persist only user changes, so stored settings are not overwritten during SSR hydration.
- Keep minute aggregation and clearly separated simulated timelines in a browser-safe module; render gaps for unreported minutes, and mount the clock-driven chart after hydration to prevent minute-boundary server/client text mismatches.
- Keep sample locations and ranking/label rules in a browser-safe data module so the list, map, and tests share one source of truth.
- Load Google Maps JavaScript via an effect-owned asynchronous callback loader; use the same raster renderer and semantic-token JSON dark styles on every device to avoid renderer-dependent styling, app-owned OverlayView glows, and preserve Google attribution without browser Places calls.
- Read public live aggregates through a server function and a shared Query key; anonymous validated reports use RLS, while effect-owned realtime subscriptions invalidate that key on inserts and reset signals.
- Presenter resets verify a server-only passcode before privileged writes and advance the archive cutoff atomically; never grant visitors update or delete privileges.
- Keep microphone analysis entirely in browser memory, starting AudioContext on the tap and stopping tracks on close, backgrounding, or unmount; only numeric readings are submitted.
- Live device location uses opt-in browser watchPosition with no persistence or upload; clear the watch on stop, backgrounding, and unmount, and display a separate Google marker and accuracy circle rather than changing the shared venue pin.
- The Forecast tab derives simulated minute/hour/week forecasts from typical hourly profiles in a browser-safe module, anchored to the current reading, and renders client-only because it depends on the clock.
- Resident feedback lives in its own table (once per device/place/night via unique index; device ids never readable) and is always shown beside measured dB, never merged; hidden-noise uses server-side distinct high-rater counts plus labelled sample feedback in a browser-safe module.
- The Forecast home page picks the nearest place from opt-in browser geolocation via the browser-safe `src/lib/nearby.ts` (Camden Town fallback beyond 500 m); location is never uploaded, and Noise/Crowds/Council/All places are secondary views; one sticky single-row top nav serves every view, and views live in the `?view=` search param; measuring lives on /measure (Share QR target), Home stays minimal.
- The 70 dB line is a community reference, never a legal limit; word thresholds as "our 70 dB reference line".
- Theme: device-only Day/Night/Auto choice in `src/lib/theme.ts` (Auto by London hour) sets `html[data-theme]` after hydration; Google maps remount on theme change because their styles read tokens once.
- Feedback comments publish only via the `submitReportWithComment` server function after AI moderation (anon RLS requires comment IS NULL); "I hear this too" taps live in `feedback_echoes` (one per device per item, counts only via SECURITY DEFINER function) and add support figures in council evidence.
- Map markers, legend and Home tint all use `noiseTone`/`markerSize` from `src/lib/noise-scale.ts` (`--scale-*` tokens): one colour scale everywhere keeps the legend truthful.
- "Play the day" frames come from `src/lib/day-timelapse.ts` (typical Saturday profiles) and restyle existing map markers in place rather than recreating overlays, so colour/size transitions stay smooth; every animation is CSS or rAF and disabled under prefers-reduced-motion.
- "Calm for you" is decided only by `isPlaceCalmForYou` in `src/lib/comfort.ts` (quiet meter + not Hidden noise + annoyance < 6/10 or none), fed by `residentSignals`; never recommend from dB alone.
- Areas (`src/lib/areas.ts`) live in the `?area=` search param (absent = Camden Town); non-Camden areas are sample places with an explicit `profile`, and resident signals/Hidden noise apply only to Camden.
- Today/Outlook insights (sleep index, calm hours, source mix, 7-day and yearly outlook, advice) come from the browser-safe `src/lib/noise-insights.ts` and are always labelled sample data.
- Top nav is Today (home) · Outlook (`view=outlook`) · Map (`view=noise`, with an in-view Noise/Crowds/All places switch) · Council · Measure, keeping old views reachable without extra nav items.
- Reports come from a fixed 3-second recording (`MEASURE_MS`): energy-average and peak via `energyAverageDb`/`peakDb` in `src/lib/live-data.ts`; location is pre-filled from one-off geolocation (venue beyond 500 m/unavailable) and never uploaded; comments are sent only with the sharing tick.
- "Today, hour by hour" (`src/components/today-hourly-chart.tsx` + browser-safe `src/lib/today-hourly.ts`) replaces both the Next-hour and Hourly forecast cards on Today and the Forecast view: 24 typical bars on a fixed 40–90 dB scale, current hour anchored to the live reading, coloured by `noiseTone`.
- On-device sound recognition: YAMNet via @mediapipe/tasks-audio (`src/hooks/use-sound-classifier.ts`, loaded on mount, browser-only dynamic import); category→tag mapping and 40% floor live in browser-safe `src/lib/sound-tags.ts`; PCM stays in memory for the 3 s reading, only `ai_tag`/`ai_confidence` are stored beside the user's chosen tag.
