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
