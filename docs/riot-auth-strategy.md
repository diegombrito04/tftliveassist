# Riot Connection Strategy

Last verified: 2026-03-13

## What we should do now

For the current private stage, the right flow is:

1. require the user to connect their Riot profile locally on first launch
2. store `gameName`, `tagLine`, platform, and derived regional routing locally
3. keep live-status fetching as a later integration layer
4. defer true Riot Sign On until the product has a production-approved Riot application

## Why not build full Riot login now

Riot's official TFT docs say:

- RSO is only available to developers with Production level API keys
- newly approved production applications can then apply for an RSO client
- TFT overlays may not use dynamic real-time information that improves immediate performance

That means a public "Login with Riot" flow is not the right implementation target for this repository yet.

## Current implementation in this repo

The app now boots behind a local Riot connection gate:

- the user enters Riot ID components
- the app derives platform and regional routing
- the app stores the connection locally for this machine

This is intentionally not OAuth.

It is a private-alpha bootstrap so the app has a durable Riot identity context without pretending to support public RSO already.

## Planned evolution

### Phase A

- local Riot profile connection
- manual live-status stubs
- local-only development

### Phase B

- backend-assisted account resolution
- secure secret handling off the frontend
- optional active-game lookup for personal use

### Phase C

- production app approval
- Riot RSO client
- real "Login with Riot" UX

## Sources

- Riot TFT docs:
  - `https://developer.riotgames.com/docs/tft`
- Riot API catalog:
  - `https://developer.riotgames.com/apis/`
- Riot FAQ on RSO:
  - `https://developer.riotgames.com/docs/faqs`
- Riot Riot-ID / region guidance:
  - `https://developer.riotgames.com/docs/summoner-name-to-riot-id-faq`
- Riot TFT developer relations policy:
  - `https://support-developer.riotgames.com/hc/en-us/articles/22698732381587-Teamfight-Tactics`
