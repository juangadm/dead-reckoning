/* ============================================
   Dead Reckoning — Map Module
   MapLibre setup, trail rendering, reveal animation
   ============================================ */

let map;
let trailAnimationFrame = null;
let revealAnimationFrame = null;

// Ship heading marker element
let headingMarker = null;

// Guess marker
let guessMarker = null;

// Origin/destination markers
let originMarker = null;
let destMarker = null;

export function initMap() {
  return new Promise((resolve) => {
    map = new maplibregl.Map({
      container: 'map',
      style: {
        version: 8,
        glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        sources: {
          'carto-dark': {
            type: 'raster',
            tiles: [
              'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
              'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
              'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'
            ],
            tileSize: 256,
            attribution: '&copy; <a href="https://carto.com/">CARTO</a>'
          }
        },
        layers: [
          {
            id: 'carto-dark-layer',
            type: 'raster',
            source: 'carto-dark',
            paint: {
              'raster-brightness-max': 0.45,
              'raster-contrast': 0.2,
              'raster-saturation': -0.5
            }
          }
        ]
      },
      center: [20, 20],
      zoom: 2.5,
      minZoom: 1.5,
      maxZoom: 12,
      attributionControl: false
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

    map.on('load', () => {
      addTrailSources();
      addPortSources();
      addRevealSources();
      resolve(map);
    });
  });
}

export function getMap() {
  return map;
}

// ---- Trail Sources & Layers ----

function addTrailSources() {
  // Main trail source
  map.addSource('trail', {
    type: 'geojson',
    data: emptyLineString()
  });

  // Dark gap source (dashed line across AIS gap)
  map.addSource('trail-gap', {
    type: 'geojson',
    data: emptyLineString()
  });

  // Trail glow — outer
  map.addLayer({
    id: 'trail-glow-outer',
    type: 'line',
    source: 'trail',
    paint: {
      'line-color': '#00b8d4',
      'line-width': 14,
      'line-blur': 14,
      'line-opacity': 0.15
    }
  });

  // Trail glow — inner
  map.addLayer({
    id: 'trail-glow-inner',
    type: 'line',
    source: 'trail',
    paint: {
      'line-color': '#00e5ff',
      'line-width': 6,
      'line-blur': 6,
      'line-opacity': 0.4
    }
  });

  // Trail core
  map.addLayer({
    id: 'trail-core',
    type: 'line',
    source: 'trail',
    paint: {
      'line-color': '#b2fff9',
      'line-width': 2,
      'line-opacity': 0.9
    }
  });

  // Dark gap — dashed red line
  map.addLayer({
    id: 'trail-gap-line',
    type: 'line',
    source: 'trail-gap',
    paint: {
      'line-color': '#ff3d3d',
      'line-width': 2,
      'line-opacity': 0.6,
      'line-dasharray': [4, 6]
    }
  });
}

// ---- Port Sources & Layers ----

function addPortSources() {
  map.addSource('ports', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] }
  });

  // Port dots
  map.addLayer({
    id: 'port-dots',
    type: 'circle',
    source: 'ports',
    paint: {
      'circle-radius': [
        'interpolate', ['linear'], ['zoom'],
        2, 2,
        5, 4,
        8, 6
      ],
      'circle-color': '#ffffff',
      'circle-opacity': [
        'interpolate', ['linear'], ['zoom'],
        2, 0.2,
        5, 0.5,
        8, 0.7
      ],
      'circle-stroke-width': 0,
    }
  });

  // Port labels
  map.addLayer({
    id: 'port-labels',
    type: 'symbol',
    source: 'ports',
    minzoom: 4,
    layout: {
      'text-field': ['get', 'name'],
      'text-size': [
        'interpolate', ['linear'], ['zoom'],
        4, 9,
        8, 12
      ],
      'text-offset': [0, 1.2],
      'text-anchor': 'top',
      'text-font': ['Open Sans Regular', 'Arial Unicode MS Regular'],
      'text-allow-overlap': false
    },
    paint: {
      'text-color': 'rgba(255, 255, 255, 0.5)',
      'text-halo-color': 'rgba(6, 6, 18, 0.8)',
      'text-halo-width': 1
    }
  });

  // Selected port highlight ring
  map.addSource('selected-port', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] }
  });

  map.addLayer({
    id: 'selected-port-ring',
    type: 'circle',
    source: 'selected-port',
    paint: {
      'circle-radius': 10,
      'circle-color': 'transparent',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ffd740',
      'circle-opacity': 1
    }
  });
}

// ---- Reveal Sources & Layers ----

function addRevealSources() {
  map.addSource('reveal-route', {
    type: 'geojson',
    data: emptyLineString()
  });

  // Reveal route — golden glow
  map.addLayer({
    id: 'reveal-route-glow',
    type: 'line',
    source: 'reveal-route',
    paint: {
      'line-color': '#ffd740',
      'line-width': 8,
      'line-blur': 8,
      'line-opacity': 0.3
    }
  });

  // Reveal route — core
  map.addLayer({
    id: 'reveal-route-core',
    type: 'line',
    source: 'reveal-route',
    paint: {
      'line-color': '#ffd740',
      'line-width': 2.5,
      'line-opacity': 0.8
    }
  });

  // Guess marker source
  map.addSource('guess-marker', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] }
  });

  map.addLayer({
    id: 'guess-marker-ring',
    type: 'circle',
    source: 'guess-marker',
    paint: {
      'circle-radius': 12,
      'circle-color': 'transparent',
      'circle-stroke-width': 3,
      'circle-stroke-color': '#ff8f00'
    }
  });

  // Destination marker source
  map.addSource('dest-marker', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] }
  });

  map.addLayer({
    id: 'dest-marker-dot',
    type: 'circle',
    source: 'dest-marker',
    paint: {
      'circle-radius': 8,
      'circle-color': '#ffd740',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff'
    }
  });

  // Origin marker source
  map.addSource('origin-marker', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] }
  });

  map.addLayer({
    id: 'origin-marker-dot',
    type: 'circle',
    source: 'origin-marker',
    paint: {
      'circle-radius': 6,
      'circle-color': 'transparent',
      'circle-stroke-width': 2,
      'circle-stroke-color': 'rgba(255, 255, 255, 0.5)'
    }
  });
}

// ---- Port Data ----

export function setPortsData(geojson) {
  if (map.getSource('ports')) {
    map.getSource('ports').setData(geojson);
  }
}

export function highlightSelectedPort(coordinates) {
  if (!coordinates) {
    map.getSource('selected-port').setData({ type: 'FeatureCollection', features: [] });
    return;
  }
  map.getSource('selected-port').setData({
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      geometry: { type: 'Point', coordinates }
    }]
  });
}

// ---- Trail Rendering ----

export function updateTrail(coordinates, darkGap) {
  if (!coordinates || coordinates.length < 2) {
    map.getSource('trail').setData(emptyLineString());
    map.getSource('trail-gap').setData(emptyLineString());
    return;
  }

  // If there's a dark gap, split the trail
  if (darkGap && darkGap.gapIndex > 0 && darkGap.gapIndex < coordinates.length) {
    const beforeGap = coordinates.slice(0, darkGap.gapIndex);
    const afterGap = coordinates.slice(darkGap.gapIndex);

    // Main trail = before + after as a MultiLineString
    map.getSource('trail').setData({
      type: 'Feature',
      geometry: {
        type: 'MultiLineString',
        coordinates: [
          beforeGap.map(c => [c[0], c[1]]),
          afterGap.map(c => [c[0], c[1]])
        ]
      }
    });

    // Gap line connects last point before gap to first point after
    if (beforeGap.length > 0 && afterGap.length > 0) {
      const gapStart = beforeGap[beforeGap.length - 1];
      const gapEnd = afterGap[0];
      map.getSource('trail-gap').setData({
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: [[gapStart[0], gapStart[1]], [gapEnd[0], gapEnd[1]]]
        }
      });
    }
  } else {
    map.getSource('trail').setData({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: coordinates.map(c => [c[0], c[1]])
      }
    });
    map.getSource('trail-gap').setData(emptyLineString());
  }

  // Update heading arrow at the last point
  updateHeadingMarker(coordinates);
}

export function updateTrailToProgress(allCoordinates, progress, darkGap) {
  const count = Math.max(2, Math.floor(allCoordinates.length * progress));
  const visible = allCoordinates.slice(0, count);
  updateTrail(visible, progress >= 1 ? darkGap : null);
}

function updateHeadingMarker(coordinates) {
  if (coordinates.length < 2) {
    if (headingMarker) {
      headingMarker.remove();
      headingMarker = null;
    }
    return;
  }

  const last = coordinates[coordinates.length - 1];
  const prev = coordinates[coordinates.length - 2];
  const angle = Math.atan2(last[0] - prev[0], last[1] - prev[1]) * (180 / Math.PI);

  const el = document.createElement('div');
  el.className = 'ship-heading-arrow';
  el.style.transform = `rotate(${angle}deg)`;

  if (headingMarker) headingMarker.remove();
  headingMarker = new maplibregl.Marker({ element: el, anchor: 'center' })
    .setLngLat([last[0], last[1]])
    .addTo(map);
}

// ---- Auto-play Trail Animation ----

export function autoPlayTrail(coordinates, darkGap, durationMs = 3000) {
  return new Promise((resolve) => {
    if (trailAnimationFrame) cancelAnimationFrame(trailAnimationFrame);

    const startTime = performance.now();

    function animate(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);

      // Ease in-out
      const eased = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      updateTrailToProgress(coordinates, eased, darkGap);

      if (progress < 1) {
        trailAnimationFrame = requestAnimationFrame(animate);
      } else {
        trailAnimationFrame = null;
        resolve();
      }
    }

    trailAnimationFrame = requestAnimationFrame(animate);
  });
}

export function stopTrailAnimation() {
  if (trailAnimationFrame) {
    cancelAnimationFrame(trailAnimationFrame);
    trailAnimationFrame = null;
  }
}

// ---- Reveal Animation ----

export function animateRevealRoute(fullRoute, originCoord, destCoord, guessCoord) {
  return new Promise((resolve) => {
    if (revealAnimationFrame) cancelAnimationFrame(revealAnimationFrame);

    // Show origin marker
    map.getSource('origin-marker').setData({
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        geometry: { type: 'Point', coordinates: originCoord }
      }]
    });

    // Show destination marker
    map.getSource('dest-marker').setData({
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        geometry: { type: 'Point', coordinates: destCoord }
      }]
    });

    // Show guess marker
    if (guessCoord) {
      map.getSource('guess-marker').setData({
        type: 'FeatureCollection',
        features: [{
          type: 'Feature',
          geometry: { type: 'Point', coordinates: guessCoord }
        }]
      });
    }

    // Fit bounds to show everything
    const allCoords = [originCoord, destCoord];
    if (guessCoord) allCoords.push(guessCoord);
    fullRoute.forEach(c => allCoords.push(c));

    const bounds = allCoords.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(allCoords[0], allCoords[0]));

    map.fitBounds(bounds, {
      padding: { top: 100, bottom: 120, left: 60, right: 380 },
      duration: 1500,
      maxZoom: 8
    });

    // After camera settles, animate the route
    setTimeout(() => {
      const durationMs = 4000;
      const startTime = performance.now();

      function animate(now) {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

        const count = Math.max(2, Math.floor(fullRoute.length * eased));
        const visible = fullRoute.slice(0, count);

        map.getSource('reveal-route').setData({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: visible }
        });

        if (progress < 1) {
          revealAnimationFrame = requestAnimationFrame(animate);
        } else {
          revealAnimationFrame = null;
          resolve();
        }
      }

      revealAnimationFrame = requestAnimationFrame(animate);
    }, 1800);
  });
}

// ---- Camera ----

export function flyToTrail(coordinates) {
  if (!coordinates || coordinates.length === 0) return;

  const bounds = coordinates.reduce(
    (b, c) => b.extend([c[0], c[1]]),
    new maplibregl.LngLatBounds([coordinates[0][0], coordinates[0][1]], [coordinates[0][0], coordinates[0][1]])
  );

  map.fitBounds(bounds, {
    padding: { top: 100, bottom: 80, left: 60, right: 380 },
    duration: 2000,
    maxZoom: 7
  });
}

export function resetCamera() {
  map.flyTo({
    center: [20, 20],
    zoom: 2.5,
    duration: 1000
  });
}

// ---- Cleanup between rounds ----

export function clearMap() {
  if (trailAnimationFrame) cancelAnimationFrame(trailAnimationFrame);
  if (revealAnimationFrame) cancelAnimationFrame(revealAnimationFrame);
  trailAnimationFrame = null;
  revealAnimationFrame = null;

  map.getSource('trail').setData(emptyLineString());
  map.getSource('trail-gap').setData(emptyLineString());
  map.getSource('reveal-route').setData(emptyLineString());
  map.getSource('selected-port').setData({ type: 'FeatureCollection', features: [] });
  map.getSource('guess-marker').setData({ type: 'FeatureCollection', features: [] });
  map.getSource('dest-marker').setData({ type: 'FeatureCollection', features: [] });
  map.getSource('origin-marker').setData({ type: 'FeatureCollection', features: [] });

  if (headingMarker) {
    headingMarker.remove();
    headingMarker = null;
  }
}

// ---- Port Click Handler ----

export function onPortClick(callback) {
  map.on('click', 'port-dots', (e) => {
    if (e.features && e.features.length > 0) {
      const feature = e.features[0];
      callback(feature);
    }
  });

  map.on('mouseenter', 'port-dots', () => {
    map.getCanvas().style.cursor = 'pointer';
  });

  map.on('mouseleave', 'port-dots', () => {
    map.getCanvas().style.cursor = '';
  });
}

// ---- Helpers ----

function emptyLineString() {
  return {
    type: 'Feature',
    geometry: {
      type: 'LineString',
      coordinates: [[0, 0], [0, 0]]
    }
  };
}
