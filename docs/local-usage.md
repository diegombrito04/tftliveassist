# Local Usage

Last verified: 2026-03-13

## What this supports today

For a private personal workflow, the app currently supports:

- local Riot profile connection
- local Riot bridge for account resolution and TFT active-game status
- desktop control center
- native Tauri overlay window
- browser overlay preview
- manual match-state editing
- live-set-aware recommendation generation

## Before you start

You need:

- Node.js installed
- a Riot developer API key for your personal use

Important:

- the Riot key should stay local and should not be bundled into the frontend
- this project uses a local bridge process for that reason

## Setup

1. Install dependencies:

```bash
npm install
```

2. Refresh the TFT data catalog:

```bash
npm run data:refresh
```

3. Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

4. Edit `.env.local` and set:

```bash
RIOT_API_KEY=your_riot_dev_key
VITE_RIOT_BRIDGE_URL=http://127.0.0.1:47831
```

## Run it

Start the Riot bridge in terminal 1:

```bash
set -a
source .env.local
set +a
npm run riot:bridge
```

Start the app in terminal 2:

```bash
npm run dev
```

For the real desktop app with the separate overlay window:

```bash
npm run tauri:dev
```

## How to use the app

### 1. Connect your Riot profile

When the app opens, it first asks for:

- Riot game name
- Riot tag line
- platform region

That information is stored locally on your machine so the app can resolve:

- platform host
- regional routing
- account `puuid`
- active TFT match status

### 2. Check live status

Once connected:

- the app polls the local Riot bridge
- the bridge resolves your Riot account
- the bridge checks the TFT spectator endpoint for your current `puuid`

If Riot reports an active TFT match, the app will show:

- live match detected
- queue id
- participant count
- mapped mode when possible

### 3. Use desktop mode

In the main desktop window, you use the app as the control center:

- manage Riot connection
- refresh live status
- edit the current match snapshot manually
- review recommendations
- arm, preview, or suppress the overlay

### 4. Use the overlay window

If you are running `npm run tauri:dev`, the display panel controls a separate native overlay window.

That window is intentionally compact and focuses on:

- recommended line
- carry and frontline anchor
- buy-now priorities
- next action
- current live-status summary

The desktop app and the overlay window share the same local Riot connection, display preferences, and manual game-state snapshot.

### 5. Arm or disable the overlay

From the desktop control center, use:

- `Enable in-match overlay`
- `Preview Overlay`
- `Hide For Now`

If enabled:

- the native overlay opens automatically during a detected TFT match
- the overlay keeps using the current shared recommendation context

If disabled:

- the app keeps working in desktop mode
- the overlay is treated as off even if a live match is detected

If you click `Preview Overlay`:

- the native overlay opens immediately, even outside a live match

If you click `Hide For Now`:

- the overlay hides immediately
- if it was auto-opened for the current match, it stays suppressed until the match ends or you preview it again

### 6. Browser-only preview

If you run only `npm run dev`, there is no separate native overlay window.

In that case, the display panel offers:

- `Desktop`
- `Overlay Preview`

That gives you the same compact surface inside the browser app so you can iterate on layout without launching Tauri.

## Current limitation

This is still a private-alpha implementation.

That means:

- Riot Sign On is not implemented
- current board / shop / bench data are still entered manually
- live Riot status currently focuses on active-match detection, not full real-time board state
- a full always-on-top native overlay depends on running through Tauri, not browser-only dev mode

## Related docs

- Riot connection strategy: [docs/riot-auth-strategy.md](/Users/diegomazurokbrito/Desktop/tftliveassist/docs/riot-auth-strategy.md)
- TFT data sources: [docs/tft-data-sources.md](/Users/diegomazurokbrito/Desktop/tftliveassist/docs/tft-data-sources.md)
- Architecture: [docs/architecture.md](/Users/diegomazurokbrito/Desktop/tftliveassist/docs/architecture.md)
