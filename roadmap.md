# Camden Noise Map
## Plain-language comfort guidance
- [x] Add sound comparisons and 55/65/75 dB sensitivity presets; 22 comfort rule tests passed.
- [x] Verify tap-started microphone measurement, frozen reading, saved comfortable limits, too-loud fallback/clamping, phone layout, and no comfort-measurement uploads.
## Guardian certificate
- [x] Add certificates after successful submissions, private names, and device-only milestone progress; nine guardian tests passed.
- [x] Verify real saved reports, downloaded PNG appearance, desktop link copying, name privacy, persisted counts, mobile layout, and the phone-sharing branch with a mocked native share API.
- [ ] Verify the native share sheet on a physical phone — requires a real iPhone or Android device.
## Council evidence report
- [x] Add street selection, a short summary card, and copy-to-email text with explicit sample-history and live-report scope.
- [x] Verify summary values with 19 council tests and desktop/mobile generation, clipboard contents, and manual-copy fallback through the UI.
## Place detail panels
- [x] Add 24-hour weekday/weekend sample profiles and quietest/loudest visiting times; ten hourly profile tests passed.
- [x] Open the same comfort-colored detail chart from map and list selection handlers.
- [x] Verify daily patterns, day switching, comfort colors, and desktop/mobile details through list selections.
- [ ] Verify live Google Maps marker-to-details interaction on an authorized deployed origin — live Maps testing is unsupported in the sandbox.
## Personal comfort level
- [x] Add a device-saved 50–85 dB slider (default 65) and count of places under the threshold.
- [x] Apply calm teal highlights and tags below the threshold; fade other map markers and list rows.
- [x] Verify threshold boundaries, saved settings, live-data classification, and phone/desktop controls; ten comfort tests and browser flows passed.
- [ ] Verify calm Google Maps glows on an authorized deployed origin — Maps rendering is not supported in the sandbox.
## Council and mobile corrections
- [x] Vary four-week council history by place, match sources, and apply action thresholds; 17 council tests passed.
- [x] Use one explicitly configured dark map style and raster renderer on all devices; hide the obstructing mobile location card.
- [x] Verify council/mobile controls and successful passcode-protected reset through the UI; reports remain archived, not deleted.
- [ ] Verify actual Google Maps dark rendering on an authorized deployed origin — Maps rendering cannot be tested in the sandbox.
## Minute-by-minute noise timeline
- [x] Add a selected-location noise chart with minute averages, time scrubbing, playback, and smooth sample history.
- [x] Verify minute aggregation, missing-data handling, saved live reports in the chart, and desktop/mobile layout; 20 data tests passed.
## Live device location
- [x] Add opt-in real-time device location, a private map marker, accuracy circle, stop control, and permission errors.
- [x] Verify live coordinate updates, stop/unmount cleanup, permission denial, and mobile layout; five location tests passed.
- [ ] Verify Google location marker and accuracy circle on the authorized published site — sandbox Maps checks are unsupported.
## Selected security fixes
- [x] Restrict anonymous report inserts to valid readings and server timestamps.
- [x] Restrict public reset reads to the single shared state.
- [x] Verify anonymous reporting and realtime; all six database security tests passed.
- [ ] Update the two selected finding statuses after draft acceptance — the security tool cannot update project findings from a draft.

- [x] Build dark sidebar and ranked Noise/Crowds views.
- [x] Add Camden map with heat glows and linked selection.
- [x] Verify data rules, map interaction, and mobile layout.

## Live hackathon demo
- [x] Replace OpenFreeMap with Google Maps, preserving linked heat hotspots.
- [x] Use Chinese in chat; keep app interface English.
- [x] Add phone measurement, manual fallback, and anonymous shared reports.
- [x] Connect real-time map, ranking, counter, and report pulses.
- [x] Add QR sharing and simulated council history.
- [x] Add passcode-protected presenter reset.
- [x] Verify two independent browser report flows, microphone analysis, manual fallback, reset protection, and mobile layout.
- [ ] Set exact venue pin — waiting for the venue address; currently uses Camden Town with an explicit notice.
- [ ] Verify Google Maps rendering and glows on a published authorized origin — live Maps checks are unsupported in the sandbox.
- [ ] Verify microphone on physical iPhone Safari and Android Chrome — requires real devices; fake-device Chromium measurement passed.