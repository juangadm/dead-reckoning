# CLAUDE.md — Dead Reckoning

## Project Overview

Dead Reckoning is a browser-based maritime geography guessing game. Players are shown a ship's AIS (Automatic Identification System) trail on a dark-themed map and must guess which port the ship is headed to. The game features two modes: **Career** (standard 5-round game) and **Dark Fleet** (ships that went dark — had AIS signal gaps).

The project is a static frontend application — no build step, no bundler, no server-side code. It runs directly in the browser via ES modules.

## Tech Stack

- **Vanilla JavaScript** (ES modules, no framework)
- **MapLibre GL JS** v4.7.1 (map rendering, loaded via CDN)
- **CARTO Dark** basemap tiles
- **Google Fonts**: JetBrains Mono (data/UI), Playfair Display (narrative text)
- **Node.js** scripts in `pipeline/` for offline data processing (not needed at runtime)

## Repository Structure

```
dead-reckoning/
├── index.html              # Single-page entry point
├── css/
│   └── styles.css          # All styles, CSS custom properties, responsive layout
├── js/
│   ├── app.js              # Main controller — state machine, boots the game, wires modules
│   ├── game.js             # Game state, scoring, streaks, ranks, localStorage stats, share card
│   ├── map.js              # MapLibre setup, trail/port/reveal sources & layers, animations
│   ├── ports.js            # ~70 major world ports as a GeoJSON FeatureCollection (static data)
│   ├── ui.js               # DOM manipulation — overlays, guess panel, scrubber, reveal
│   └── utils.js            # Pure utility functions — haversine, scoring, formatting, easing
├── data/
│   └── journeys.json       # 20 pre-built ship voyages with trails, routes, and narratives
├── assets/
│   └── ships/              # SVG silhouettes for ship types (bulk, cargo, container, tanker)
├── pipeline/               # Offline Node.js data processing scripts
│   ├── download-ports.js   # Parse World Port Index CSV → ports.js
│   ├── extract-voyages.js  # Parse raw AIS CSV → journeys.json
│   └── generate-narratives.js  # Add narrative text and debrief clues to voyages
└── .gitignore
```

## Architecture

### Module Dependency Graph

```
app.js (controller)
├── map.js    — MapLibre map, trail rendering, camera, reveal animation
├── game.js   — Game state creation, scoring, round management, share
├── ui.js     — DOM overlays, panels, scrubber, event wiring
├── ports.js  — Static GeoJSON port data
└── utils.js  — Pure functions (haversine, scoring, formatting)
```

`app.js` is the orchestrator. It imports from all other modules and wires them together. The other modules do not import from `app.js` and have minimal cross-dependencies:
- `ui.js` imports from `utils.js` and `game.js` (for rank/share helpers)
- `game.js` imports from `utils.js`
- `map.js`, `ports.js`, and `utils.js` have no internal imports

### Game Flow State Machine

1. **Boot**: Load map + journey data in parallel → show title screen
2. **Title screen**: Player picks mode (Career / Dark Fleet)
3. **Round start**: Clear map → show narrative/scrubber/guess panel → fly camera to trail → auto-play trail animation
4. **Guessing**: Player selects a port (from panel list or map click) → submit
5. **Reveal**: Hide game UI → animate full route reveal → show score overlay with debrief
6. **Next round** or **End screen**: After 5 rounds, show final score with rank and share option

### Key Game Concepts

- **Trail**: The last 48 hours of a ship's AIS positions, rendered as a glowing cyan line on the map
- **Dark gap**: An AIS signal gap (>4 hours) shown as a dashed red line — indicates the ship went dark
- **Scoring**: `max(0, 5000 - floor(distanceNM))` with a 1.5x streak multiplier at 2+ consecutive good guesses (<500 NM)
- **Ranks**: Deckhand (0) → Able Seaman (5000) → Bosun (10000) → First Mate (15000) → Captain (20000) → Admiral (23000)

## Development

### Running Locally

No build step required. Serve the project root with any static HTTP server:

```bash
# Python
python3 -m http.server 8000

# Node.js (npx)
npx serve .

# VS Code Live Server extension also works
```

Then open `http://localhost:8000` in a browser.

### No Build System / No Dependencies

The frontend has zero npm dependencies. All libraries (MapLibre) are loaded via CDN `<script>` tags in `index.html`. JavaScript uses native ES module `import`/`export`.

### Data Pipeline (Offline)

The `pipeline/` scripts are Node.js (ES modules) used to process raw AIS data into game-ready JSON. They are **not** needed for normal development — the game ships with pre-built `data/journeys.json` and `js/ports.js`.

```bash
# Extract voyages from raw AIS CSV (Danish Maritime Authority or NOAA format)
node pipeline/extract-voyages.js --input ./raw-ais/data.csv --output ./data/journeys.json --count 20

# Add narrative text and debrief clues to extracted voyages
node pipeline/generate-narratives.js --input ./data/journeys.json

# Regenerate ports.js from World Port Index CSV (optional)
node pipeline/download-ports.js
```

Raw AIS data files go in `raw-ais/` (gitignored).

## Code Conventions

### JavaScript

- ES modules with `import`/`export` throughout (`type="module"` in the HTML script tag)
- Module-level state variables (e.g., `let map;` in map.js, `let gameState;` in app.js)
- Functions are exported individually (named exports, no default exports)
- Callback-based event wiring pattern: modules expose `onXyz(callback)` functions that app.js calls during boot
- No classes — functional style with plain objects for state
- Coordinates are always `[longitude, latitude]` (GeoJSON convention)
- `$()` and `$$()` shorthand for `querySelector`/`querySelectorAll` in ui.js
- File headers use block comment style: `/* ============ Module Name ============ */`

### CSS

- CSS custom properties defined in `:root` for all colors, fonts, and sizes
- Color palette: deep navy background (`#060612`), cyan trails (`#00e5ff`), gold accents (`#ffd740`), red for dark gaps (`#ff3d3d`)
- Two font families: `--font-data` (JetBrains Mono) for UI elements, `--font-narrative` (Playfair Display) for story text
- `.hidden` class pattern for show/hide with CSS transitions
- Mobile responsive at 768px breakpoint
- BEM-lite naming (e.g., `mode-btn--dark`, `port-item-name`)

### Data Formats

- **ports.js**: GeoJSON `FeatureCollection` with `Point` features. Properties: `id`, `name`, `country`, `countryCode`, `region`
- **journeys.json**: Array of voyage objects with: `ship` (name, type, flag, speed), `origin`/`destination` (portId, name, coordinates), `trailCoordinates` (array of `[lng, lat, timestamp]`), `fullRouteCoordinates` (array of `[lng, lat]`), `darkGap` object, `narrative` string, `debrief` array

### Git

- Commit messages are imperative, descriptive ("Add ship type SVG silhouettes for narrative bar")
- No build artifacts committed
- `raw-ais/`, `node_modules/`, and pipeline output scripts are gitignored

## Map Layer Architecture (MapLibre)

The map uses GeoJSON sources and style layers organized in this order:

| Source | Layers | Purpose |
|---|---|---|
| `trail` | `trail-glow-outer`, `trail-glow-inner`, `trail-core` | Ship's visible AIS trail (cyan glow effect) |
| `trail-gap` | `trail-gap-line` | Dashed red line across AIS signal gaps |
| `ports` | `port-dots`, `port-labels` | Clickable port markers on the map |
| `selected-port` | `selected-port-ring` | Gold ring highlight on selected port |
| `reveal-route` | `reveal-route-glow`, `reveal-route-core` | Gold line showing full route during reveal |
| `guess-marker` | `guess-marker-ring` | Orange ring at player's guessed port |
| `dest-marker` | `dest-marker-dot` | Gold dot at actual destination |
| `origin-marker` | `origin-marker-dot` | Subtle ring at origin port |

## Common Modification Patterns

### Adding a new port

Add a GeoJSON `Feature` to the appropriate region section in `js/ports.js`:

```js
{
  type: "Feature",
  properties: {
    id: "port-slug",          // kebab-case unique ID
    name: "Port Name",
    country: "Country",
    countryCode: "XX",        // ISO 3166-1 alpha-2
    region: "Region Name"     // Must match REGIONS array in ui.js
  },
  geometry: { type: "Point", coordinates: [longitude, latitude] }
}
```

### Adding a new voyage

Add an entry to `data/journeys.json` following the existing schema. Required fields: `id`, `ship`, `origin`, `destination`, `trailCoordinates`, `fullRouteCoordinates`, `hasDarkGap`, `darkGap`, `narrative`, `debrief`.

### Adding a new game mode

1. Add a new button in `index.html` inside `.mode-picker` with a `data-mode` attribute
2. Handle the mode in `createGameState()` in `game.js` (filter journeys)
3. Wire the mode selection in `app.js` (already generic via `handleModeSelect`)

### Modifying scoring

Scoring formula lives in `utils.js:calculateScore()`. Streak logic is in `game.js:submitGuess()`. Rank thresholds are the `RANKS` array in `game.js`.

## Testing

There is no automated test suite. Testing is manual — open the game in a browser and play through rounds.

## Important Notes

- The game requires an internet connection for MapLibre, CARTO tiles, and Google Fonts (all loaded via CDN)
- `journeys.json` contains pre-computed coordinate data (~300KB) — avoid adding large numbers of additional voyages without considering file size
- Trail coordinates include timestamps as the third element (`[lng, lat, unixTimestamp]`) while full route coordinates are just `[lng, lat]`
- The `pipeline/generate-journeys.js` script is gitignored — it was used during initial development and is not committed
- localStorage is used for persistent stats under the key `dead-reckoning-stats`
