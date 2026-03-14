# TFT Live Assistant

TFT Live Assistant is a desktop companion app with overlay ambitions for Teamfight Tactics.
Its core goal is not to show static meta comps, but to read the current match context and recommend the best strategic direction for the next decision.

This repository starts with the product foundation and a phase-1 prototype:

- manual game-state input
- live-set-aware decision engine
- recommendation layer
- desktop-ready frontend scaffold prepared for Tauri
- local Riot profile connection
- local Riot bridge for private live-status checks
- desktop control center plus native Tauri overlay window

## Product principles

- No injection
- No process memory reading
- No client hooks
- No automation or input sending
- Companion app only
- Decision support first, capture automation later

## Architecture

The codebase is intentionally split by responsibility:

- `src/core/decision`: raw heuristics and scoring
- `src/core/catalog`: TFT catalog queries for live sets and modes
- `src/core/riot`: Riot routing and bridge client helpers
- `src/core/recommendation`: user-facing interpretation of decision output
- `src/core/normalize`: capture normalization contracts
- `src/core/data`: imported TFT catalog snapshots
- `src/core/types`: source-of-truth contracts
- `src/features/account`: Riot connection onboarding
- `src/features/display`: desktop / overlay mode controls
- `src/features/live-status`: active-game status UX
- `src/features/manual-state`: phase-1 manual game-state entry
- `src/features/overlay`: compact in-game surface
- `src/features/recommendations`: overlay-style UI blocks
- `src-tauri`: desktop shell

Full architecture notes live in [docs/architecture.md](/Users/diegomazurokbrito/Desktop/tftliveassist/docs/architecture.md).

## Current phase

This foundation currently supports:

1. Receive a manual snapshot of the match.
2. Connect a local Riot profile for private use.
3. Check live TFT status through a local Riot bridge.
4. Score live-set-aware directions from the current TFT catalog.
5. Return clear recommendations, immediate priorities, and next action.
6. Run the desktop control center and a separate native overlay window from the same app state.

The engine now derives lines from the live set catalog instead of relying only on abstract placeholder archetypes.

## TFT data snapshot

The repository now includes a local importer that normalizes current TFT gameplay data into a project-owned catalog.

- full catalog output: `data/tft-catalog.json`
- frontend summary output: `src/core/data/generated/tftCatalogSummary.json`
- frontend runtime output: `src/core/data/generated/tftRuntimeCatalog.json`
- refresh command: `npm run data:refresh`

The importer uses CommunityDragon as the primary gameplay source and keeps a curated live-mode layer for public modes verified from official TFT news and Riot client metadata.

## Local development

1. Install dependencies:

```bash
npm install
```

2. Refresh the TFT catalog:

```bash
npm run data:refresh
```

3. Create `.env.local` from `.env.example` and set:

```bash
RIOT_API_KEY=your_riot_dev_key
VITE_RIOT_BRIDGE_URL=http://127.0.0.1:47831
```

4. Start the local Riot bridge in one terminal:

```bash
npm run riot:bridge
```

5. Start the UI in another terminal:

```bash
npm run dev
```

Run the desktop shell:

```bash
npm run tauri:dev
```

Full local usage notes live in [docs/local-usage.md](/Users/diegomazurokbrito/Desktop/tftliveassist/docs/local-usage.md).

## Desktop and overlay modes

The app now supports two ways of working:

- `Desktop control center`:
  full workspace for Riot connection, live status, manual snapshot editing, and overlay controls.
- `Native overlay window`:
  separate Tauri window using the same recommendation engine and shared local state.
- `Browser overlay preview`:
  fallback in-app preview when you are not running through Tauri.

When you run `npm run tauri:dev`, the main desktop window stays as the control center and the overlay can be shown, hidden, and auto-armed from that window. When you run only `npm run dev`, the overlay is available as an in-app preview instead.

## Next steps

- Resolve Riot account data and active-game info through the local bridge for personal use.
- Add SQLite persistence for snapshots, connection history, and recommendation history.
- Introduce capture adapters and OCR / vision experiments.
- Split the runtime catalog bundle more aggressively to reduce frontend chunk size.
