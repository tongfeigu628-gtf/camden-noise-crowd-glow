# QuietCast: the noise forecast for Camden

**Live app:** https://camden-noise-crowd-glow.lovable.app

Noise-sensitive people can't know in advance where and when it will be loud, so many stop going out. QuietCast is a weather forecast for noise. Phones become noise sensors: residents measure and report noise, everyone can see where and when it's calm, and over time the reports build evidence of streets that are too loud night after night, so the council can act on opening hours, licensing and busking rules.

Built at the **RISE Challenge hackathon, Camden, November 2026**.

## Features

### For you
- **Today**: current noise for your area, "feels like" comparisons and a 24-hour colour forecast
- **My comfort level**: pick how sensitive you are and see places that are calm for you right now, with walking directions
- **Outlook**: 7-day and seasonal noise forecast
- **Map**: noise glows across Camden, with a "Play the day" timelapse

### For everyone
- **Measure**: a 3-second phone measurement. An on-device AI sound model (YAMNet via MediaPipe) recognises the type of noise. Audio is never recorded or uploaded.
- **Resident feedback**: how much the noise bothers you, shown next to the measured level, never merged into one score
- **Hidden noise**: places that are quiet on the meter but rated 8/10 or more by at least 3 residents, often low-frequency hum or bass
- **Council view**: loud nights per street, main sources, suggested actions and evidence reports

## Data and limitations
- Forecasts, history and most place data are **simulated sample data** for the demo.
- Phone readings are approximate and uncalibrated, and miss most low-frequency sound.
- The 70 dB line is a community reference, not a legal limit. UK councils judge noise nuisance by volume, duration, frequency, time and setting, not decibels alone.
- Participants are self-selected and do not represent all residents.

## Tech
Built with [Lovable](https://lovable.dev): React and TypeScript (TanStack Start), Lovable Cloud (Supabase) for live reports, Google Maps, and MediaPipe Audio (YAMNet) for on-device sound recognition.

## Run locally
```bash
npm install
npm run dev
```

## Team
- Name 1
- Name 2
- Name 3
- Name 4

## License
MIT
