# TFT Data Sources and Mode Inventory

Last verified: 2026-03-13

## Executive summary

For this project, the best source split today is:

- Riot official APIs for account-linked data, match history, ranked, service status, and possibly active-game presence.
- CommunityDragon for static gameplay content such as champions, traits, items, augments, set variants, and queue metadata.
- Official TFT news / patch notes to determine which public modes are actually live right now.

Important policy note:

Riot's TFT policy explicitly says products will not be approved if they provide dynamic real-time information or dictate player decisions during gameplay.
That directly conflicts with a live overlay that adapts recommendations based on the current in-game state.

## What is publicly available right now

### 1. Riot official APIs

The Riot Developer Portal currently lists these TFT-related APIs:

- `spectator-tft-v5`
- `tft-league-v1`
- `tft-match-v1`
- `tft-status-v1`
- `tft-summoner-v1` (RSO)
- `riot/account/v1` through RSO flows

These are the official APIs we should treat as canonical whenever they cover the use case.

What they are good for:

- linking a Riot account
- pulling recent matches
- reading ranked and leaderboard information
- platform/status checks
- possibly detecting or inspecting active games at a high level

What they do not appear to solve by themselves for this project:

- full real-time board state
- shop contents
- bench contents
- live item placements
- live augment-aware decisioning during a match

That means the official APIs are valuable, but they are not enough by themselves to power the original real-time contextual overlay concept.

### 2. Riot official static data guidance

Riot's TFT support documentation still points developers to Data Dragon for static TFT assets such as:

- `tft-augments.json`
- `tft-champion.json`
- `tft-item.json`
- `tft-queues.json`

However, Riot also notes that Data Dragon updates are manual and not always immediate after each patch.
Because of that, Data Dragon is useful as a fallback or for image assets, but not ideal as our primary freshness source.

### 3. CommunityDragon gameplay dataset

The most useful current gameplay dataset we verified is:

- `https://raw.communitydragon.org/latest/cdragon/tft/en_us.json`

This is the best candidate for our local source of truth for gameplay content.

After inspecting it on 2026-03-13, it currently contains:

- top-level keys: `items`, `setData`, `sets`
- `setData`: 34 set / mutator variants
- `sets`: numbered set buckets like `13`, `14`, `15`, `16`

Important implementation detail:

- `setData[*].champions` contains full champion objects
- `setData[*].traits` contains full trait objects
- `setData[*].items` is a list of string ids that resolve into the global `items` dataset
- `setData[*].augments` is also a list of string ids that resolve into the global `items` dataset

So for our importer, `items` and `augments` should be normalized from the same global catalog keyed by `apiName`.

### 4. CommunityDragon mode metadata

Useful auxiliary files:

- `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/tftsets.json`
- `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/queues.json`
- `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/tftgamevariations.json`

What we found:

- `tftsets.json` currently lists active set metadata including:
  - `TFTSet15` -> `K.O. Coliseum`
  - `TFTSet16` -> `Lore & Legends`
  - `TFTSet4_Act2` -> `Revival: Festival of Beasts`
  - `TFTSetEventCT`
- `queues.json` contains 336 queue definitions, including public, historical, custom, test, bot, and internal queue variants
- `tftgamevariations.json` contains mode / ruleset variation descriptors, but not a clean "currently public modes" list

Conclusion:

`queues.json` is useful for queue ids and labels, but it is not a reliable source of truth for "what is live to players today" because it includes historical and internal queues.

## Public TFT modes confirmed as current on 2026-03-13

Using official TFT news / patch sources plus CommunityDragon metadata, the public modes I could confirm are:

- Standard / Ranked on `Lore & Legends`
- Double Up
- `Revival: Festival of Beasts`
- `Choncc's Treasure` from 2026-03-04 through 2026-04-14

Not current / not safe to assume live:

- Hyper Roll as a permanent mode. Riot said patch 14.8 in 2025 was its final permanent patch.
- Tocker's Trials
- Soul Brawl
- Fortune's Favor
- Ao Shin's Ascent
- Pengu's Party

Those still appear in queue metadata or past articles, but I did not verify them as currently live public queues.

## Recommended source strategy for this repo

### Primary gameplay catalog

Use CommunityDragon `cdragon/tft/en_us.json` as the main imported data source for:

- champions
- traits
- augments
- items
- set variants / mutators

Store a normalized local snapshot by patch / date so the decision engine does not depend on live network calls.

### Mode catalog

Use a combination of:

- CommunityDragon `tftsets.json`
- CommunityDragon `queues.json`
- an explicit curated allowlist maintained by us

Reason:

CommunityDragon exposes too many legacy and internal queues to use blindly.

### Player and match data

Use Riot official APIs for:

- account linking
- match history
- ranked state
- service health

These should remain server-side if we ever handle production keys or RSO.

## Policy risk for the current product direction

This is the main blocker we need to acknowledge clearly.

Riot's TFT developer policy says they do not approve:

- apps that provide dynamic, real-time information
- apps that dictate player decisions
- suggestions based on the player's current game state during the match
- overlays that improve immediate performance during gameplay

That means the original concept of:

- reading the current board, shop, bench, items, augments, HP, and gold
- adapting recommendations live
- telling the player what to buy / hold / sell / roll right now

is in direct tension with Riot's written policy.

Safer directions:

- pre-game comp explorer
- post-game coaching
- VOD review / replay analysis
- manual sandbox tool outside live play
- practice simulator with manually entered state

## Best next step

The strongest next move is:

1. build a local TFT data importer around `cdragon/tft/en_us.json`
2. normalize it into our own `champions / traits / items / augments / modes` tables
3. keep the decision engine in manual-snapshot mode until we decide how to align the product with Riot policy

## Sources

- Riot TFT developer policy and static-data guidance:
  - `https://support-developer.riotgames.com/hc/en-us/articles/22698732381587-Teamfight-Tactics`
- Riot API catalog:
  - `https://developer.riotgames.com/apis/`
- Riot TFT docs overview:
  - `https://developer.riotgames.com/docs/tft`
- CommunityDragon gameplay dataset:
  - `https://raw.communitydragon.org/latest/cdragon/tft/en_us.json`
- CommunityDragon active set metadata:
  - `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/tftsets.json`
- CommunityDragon queue metadata:
  - `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/queues.json`
- CommunityDragon game variations:
  - `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/tftgamevariations.json`
- Lore & Legends launch:
  - `https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/lore-and-legends-gameplay-overview/`
- Revival: Festival of Beasts:
  - `https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/lunar-revel-2026-revival-festival-of-beasts`
- Choncc's Treasure return:
  - `https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/choncc-s-treasure-returns`
- Hyper Roll sunset reference:
  - `https://teamfighttactics.leagueoflegends.com/en-sg/news/game-updates/teamfight-tactics-patch-14-8-notes-2025/`
