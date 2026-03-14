# Architecture Foundation

## Product goal

Build a real-time TFT decision assistant that helps the player answer:

- What direction makes the most sense right now?
- What should I buy, hold, ignore, or sell?
- Should I econ, level, roll, stabilize, or pivot?

The assistant must remain a separate companion app and never automate gameplay.

## Layer boundaries

### 1. Desktop App / Overlay

Owns:

- windowing
- layout
- settings
- visual recommendation panels
- local history views

Should not own:

- strategic rules
- capture parsing logic

### 2. Game State Collector

Owns:

- screenshot capture
- OCR hooks
- computer vision adapters
- collector confidence

Should only emit raw signals.

### 3. Game State Normalizer

Owns:

- canonical names for units, items, augments, traits, stages, and rounds
- patch-aware alias handling
- confidence scoring per field

Should emit a single structured `GameState`.

### 4. Decision Engine

Owns:

- heuristics
- score weights
- direction ranking
- action priority logic
- pivot cost estimation
- risk estimation

Should return raw, machine-friendly decision output.

### 5. Meta / Patch Data Service

Owns:

- champion catalog
- item catalog
- augment catalog
- comp library
- transitions
- patch versioning

Should be the only place that changes heavily across patches.

### 6. Recommendation Layer

Owns:

- concise explanations
- confidence language
- grouping into UI panels
- tone and prioritization for the player

Should not reimplement decision heuristics.

## Initial data contracts

### `GameState`

Phase-1 fields:

- stage
- round
- level
- hp
- gold
- streak
- board
- bench
- shop
- itemComponents
- completedItems
- augments
- notes

### `DecisionSnapshot`

- derived signals
- scored directions
- raw score breakdowns
- engine timestamp

### `RecommendationViewModel`

- primary recommendation
- secondary options
- immediate buy / hold / sell / ignore suggestions
- next action
- contextual reasons
- diagnostic chips

## Decision engine v0

The first engine is intentionally heuristic-first.

For each strategic direction, the engine scores:

- item alignment
- economy and timing fit
- pair and upgrade fit
- augment fit
- board stability fit
- pivot cost
- urgency fit

The top recommendation is not "the best comp in the patch".
It is the direction with the highest expected value for the current game snapshot.

## Why the prototype uses abstract directions

The repository currently starts before a patch-data service exists.
Because of that, v0 scores broad direction profiles instead of set-specific comps.

Examples:

- AP Flex Fast 8
- AD Tempo Fast 8
- Reroll Pairs
- Low Pivot Stabilize
- Greedy Cap Line

This is enough to validate product intelligence before investing in capture automation and patch maintenance.

## Planned evolution

### Phase 1

- Manual input
- Heuristic engine
- Clear recommendations

### Phase 2

- Partial capture automation
- Normalizer confidence
- Patch-aware catalogs

### Phase 3

- Real overlay mode
- Compact in-game layout
- Fast update loop

### Phase 4

- History
- post-game review
- player pattern detection
- coaching layers

## Engineering rules

- Keep source-of-truth entities centralized.
- Keep decision logic out of UI components.
- Keep capture, normalize, decision, and recommendation isolated.
- Favor configuration-driven weights where possible.
- Build the decision engine so it can be tested without the desktop shell.
