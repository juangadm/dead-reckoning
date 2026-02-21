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
