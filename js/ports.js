/**
 * ports.js
 *
 * ~70 major world ports as a GeoJSON FeatureCollection.
 * Each Feature is a Point with properties: id, name, country, countryCode, region.
 * Coordinates are [longitude, latitude] per the GeoJSON spec.
 *
 * Usage (vanilla):  window.PORTS_GEOJSON
 * Usage (ES module): import { PORTS_GEOJSON } from './ports.js';
 */

const PORTS_GEOJSON = {
  type: "FeatureCollection",
  features: [
    // -------------------------------------------------------------------------
    // East Asia
    // -------------------------------------------------------------------------
    {
      type: "Feature",
      properties: {
        id: "shanghai",
        name: "Shanghai",
        country: "China",
        countryCode: "CN",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [121.4737, 31.2304] }
    },
    {
      type: "Feature",
      properties: {
        id: "guangzhou",
        name: "Guangzhou",
        country: "China",
        countryCode: "CN",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [113.2644, 23.1291] }
    },
    {
      type: "Feature",
      properties: {
        id: "ningbo-zhoushan",
        name: "Ningbo-Zhoushan",
        country: "China",
        countryCode: "CN",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [121.5440, 29.8683] }
    },
    {
      type: "Feature",
      properties: {
        id: "qingdao",
        name: "Qingdao",
        country: "China",
        countryCode: "CN",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [120.3826, 36.0671] }
    },
    {
      type: "Feature",
      properties: {
        id: "tianjin",
        name: "Tianjin",
        country: "China",
        countryCode: "CN",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [117.7103, 38.9870] }
    },
    {
      type: "Feature",
      properties: {
        id: "hong-kong",
        name: "Hong Kong",
        country: "China",
        countryCode: "HK",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [114.1694, 22.2868] }
    },
    {
      type: "Feature",
      properties: {
        id: "xiamen",
        name: "Xiamen",
        country: "China",
        countryCode: "CN",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [118.0894, 24.4798] }
    },
    {
      type: "Feature",
      properties: {
        id: "dalian",
        name: "Dalian",
        country: "China",
        countryCode: "CN",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [121.6147, 38.9140] }
    },
    {
      type: "Feature",
      properties: {
        id: "busan",
        name: "Busan",
        country: "South Korea",
        countryCode: "KR",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [129.0756, 35.1796] }
    },
    {
      type: "Feature",
      properties: {
        id: "incheon",
        name: "Incheon",
        country: "South Korea",
        countryCode: "KR",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [126.6319, 37.4563] }
    },
    {
      type: "Feature",
      properties: {
        id: "kaohsiung",
        name: "Kaohsiung",
        country: "Taiwan",
        countryCode: "TW",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [120.2865, 22.6163] }
    },
    {
      type: "Feature",
      properties: {
        id: "yokohama",
        name: "Yokohama",
        country: "Japan",
        countryCode: "JP",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [139.6380, 35.4437] }
    },
    {
      type: "Feature",
      properties: {
        id: "tokyo",
        name: "Tokyo",
        country: "Japan",
        countryCode: "JP",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [139.7745, 35.6524] }
    },
    {
      type: "Feature",
      properties: {
        id: "kobe",
        name: "Kobe",
        country: "Japan",
        countryCode: "JP",
        region: "East Asia"
      },
      geometry: { type: "Point", coordinates: [135.1956, 34.6723] }
    },

    // -------------------------------------------------------------------------
    // Southeast Asia
    // -------------------------------------------------------------------------
    {
      type: "Feature",
      properties: {
        id: "singapore",
        name: "Singapore",
        country: "Singapore",
        countryCode: "SG",
        region: "Southeast Asia"
      },
      geometry: { type: "Point", coordinates: [103.8198, 1.2646] }
    },
    {
      type: "Feature",
      properties: {
        id: "port-klang",
        name: "Port Klang",
        country: "Malaysia",
        countryCode: "MY",
        region: "Southeast Asia"
      },
      geometry: { type: "Point", coordinates: [101.3985, 2.9994] }
    },
    {
      type: "Feature",
      properties: {
        id: "tanjung-pelepas",
        name: "Tanjung Pelepas",
        country: "Malaysia",
        countryCode: "MY",
        region: "Southeast Asia"
      },
      geometry: { type: "Point", coordinates: [103.5510, 1.3620] }
    },
    {
      type: "Feature",
      properties: {
        id: "laem-chabang",
        name: "Laem Chabang",
        country: "Thailand",
        countryCode: "TH",
        region: "Southeast Asia"
      },
      geometry: { type: "Point", coordinates: [100.8830, 13.0835] }
    },
    {
      type: "Feature",
      properties: {
        id: "ho-chi-minh-city",
        name: "Ho Chi Minh City",
        country: "Vietnam",
        countryCode: "VN",
        region: "Southeast Asia"
      },
      geometry: { type: "Point", coordinates: [106.7520, 10.7626] }
    },
    {
      type: "Feature",
      properties: {
        id: "manila",
        name: "Manila",
        country: "Philippines",
        countryCode: "PH",
        region: "Southeast Asia"
      },
      geometry: { type: "Point", coordinates: [120.9517, 14.5176] }
    },
    {
      type: "Feature",
      properties: {
        id: "tanjung-priok",
        name: "Tanjung Priok (Jakarta)",
        country: "Indonesia",
        countryCode: "ID",
        region: "Southeast Asia"
      },
      geometry: { type: "Point", coordinates: [106.8894, -6.1053] }
    },
    {
      type: "Feature",
      properties: {
        id: "surabaya",
        name: "Surabaya",
        country: "Indonesia",
        countryCode: "ID",
        region: "Southeast Asia"
      },
      geometry: { type: "Point", coordinates: [112.7378, -7.2028] }
    },

    // -------------------------------------------------------------------------
    // South Asia
    // -------------------------------------------------------------------------
    {
      type: "Feature",
      properties: {
        id: "colombo",
        name: "Colombo",
        country: "Sri Lanka",
        countryCode: "LK",
        region: "South Asia"
      },
      geometry: { type: "Point", coordinates: [79.8428, 6.9481] }
    },
    {
      type: "Feature",
      properties: {
        id: "jawaharlal-nehru",
        name: "Jawaharlal Nehru (Nhava Sheva)",
        country: "India",
        countryCode: "IN",
        region: "South Asia"
      },
      geometry: { type: "Point", coordinates: [72.9492, 18.9500] }
    },
    {
      type: "Feature",
      properties: {
        id: "karachi",
        name: "Karachi",
        country: "Pakistan",
        countryCode: "PK",
        region: "South Asia"
      },
      geometry: { type: "Point", coordinates: [66.9851, 24.8465] }
    },
    {
      type: "Feature",
      properties: {
        id: "chittagong",
        name: "Chittagong",
        country: "Bangladesh",
        countryCode: "BD",
        region: "South Asia"
      },
      geometry: { type: "Point", coordinates: [91.8123, 22.3264] }
    },

    // -------------------------------------------------------------------------
    // Middle East
    // -------------------------------------------------------------------------
    {
      type: "Feature",
      properties: {
        id: "jebel-ali",
        name: "Jebel Ali (Dubai)",
        country: "United Arab Emirates",
        countryCode: "AE",
        region: "Middle East"
      },
      geometry: { type: "Point", coordinates: [55.0272, 25.0174] }
    },
    {
      type: "Feature",
      properties: {
        id: "jeddah",
        name: "Jeddah",
        country: "Saudi Arabia",
        countryCode: "SA",
        region: "Middle East"
      },
      geometry: { type: "Point", coordinates: [39.1728, 21.4858] }
    },
    {
      type: "Feature",
      properties: {
        id: "salalah",
        name: "Salalah",
        country: "Oman",
        countryCode: "OM",
        region: "Middle East"
      },
      geometry: { type: "Point", coordinates: [54.0114, 16.9525] }
    },

    // -------------------------------------------------------------------------
    // Europe
    // -------------------------------------------------------------------------
    {
      type: "Feature",
      properties: {
        id: "rotterdam",
        name: "Rotterdam",
        country: "Netherlands",
        countryCode: "NL",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [4.4869, 51.9036] }
    },
    {
      type: "Feature",
      properties: {
        id: "antwerp",
        name: "Antwerp",
        country: "Belgium",
        countryCode: "BE",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [4.3997, 51.2277] }
    },
    {
      type: "Feature",
      properties: {
        id: "hamburg",
        name: "Hamburg",
        country: "Germany",
        countryCode: "DE",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [9.9665, 53.5330] }
    },
    {
      type: "Feature",
      properties: {
        id: "bremerhaven",
        name: "Bremerhaven",
        country: "Germany",
        countryCode: "DE",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [8.5768, 53.5396] }
    },
    {
      type: "Feature",
      properties: {
        id: "felixstowe",
        name: "Felixstowe",
        country: "United Kingdom",
        countryCode: "GB",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [1.3509, 51.9536] }
    },
    {
      type: "Feature",
      properties: {
        id: "piraeus",
        name: "Piraeus",
        country: "Greece",
        countryCode: "GR",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [23.6263, 37.9475] }
    },
    {
      type: "Feature",
      properties: {
        id: "valencia",
        name: "Valencia",
        country: "Spain",
        countryCode: "ES",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [-0.3249, 39.4481] }
    },
    {
      type: "Feature",
      properties: {
        id: "algeciras",
        name: "Algeciras",
        country: "Spain",
        countryCode: "ES",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [-5.4349, 36.1275] }
    },
    {
      type: "Feature",
      properties: {
        id: "barcelona",
        name: "Barcelona",
        country: "Spain",
        countryCode: "ES",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [2.1686, 41.3544] }
    },
    {
      type: "Feature",
      properties: {
        id: "le-havre",
        name: "Le Havre",
        country: "France",
        countryCode: "FR",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [0.1079, 49.4944] }
    },
    {
      type: "Feature",
      properties: {
        id: "marseille",
        name: "Marseille",
        country: "France",
        countryCode: "FR",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [5.3698, 43.2965] }
    },
    {
      type: "Feature",
      properties: {
        id: "genoa",
        name: "Genoa",
        country: "Italy",
        countryCode: "IT",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [8.9263, 44.4056] }
    },
    {
      type: "Feature",
      properties: {
        id: "gdansk",
        name: "Gdansk",
        country: "Poland",
        countryCode: "PL",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [18.6596, 54.3520] }
    },
    {
      type: "Feature",
      properties: {
        id: "gothenburg",
        name: "Gothenburg",
        country: "Sweden",
        countryCode: "SE",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [11.9407, 57.6943] }
    },
    {
      type: "Feature",
      properties: {
        id: "st-petersburg",
        name: "St. Petersburg",
        country: "Russia",
        countryCode: "RU",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [30.2516, 59.8944] }
    },
    {
      type: "Feature",
      properties: {
        id: "novorossiysk",
        name: "Novorossiysk",
        country: "Russia",
        countryCode: "RU",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [37.7746, 44.7234] }
    },
    {
      type: "Feature",
      properties: {
        id: "murmansk",
        name: "Murmansk",
        country: "Russia",
        countryCode: "RU",
        region: "Europe"
      },
      geometry: { type: "Point", coordinates: [33.0816, 68.9585] }
    },

    // -------------------------------------------------------------------------
    // Africa
    // -------------------------------------------------------------------------
    {
      type: "Feature",
      properties: {
        id: "durban",
        name: "Durban",
        country: "South Africa",
        countryCode: "ZA",
        region: "Africa"
      },
      geometry: { type: "Point", coordinates: [31.0218, -29.8587] }
    },
    {
      type: "Feature",
      properties: {
        id: "cape-town",
        name: "Cape Town",
        country: "South Africa",
        countryCode: "ZA",
        region: "Africa"
      },
      geometry: { type: "Point", coordinates: [18.4328, -33.9032] }
    },
    {
      type: "Feature",
      properties: {
        id: "lagos-apapa",
        name: "Lagos (Apapa)",
        country: "Nigeria",
        countryCode: "NG",
        region: "Africa"
      },
      geometry: { type: "Point", coordinates: [3.3580, 6.4388] }
    },
    {
      type: "Feature",
      properties: {
        id: "mombasa",
        name: "Mombasa",
        country: "Kenya",
        countryCode: "KE",
        region: "Africa"
      },
      geometry: { type: "Point", coordinates: [39.6682, -4.0435] }
    },
    {
      type: "Feature",
      properties: {
        id: "dar-es-salaam",
        name: "Dar es Salaam",
        country: "Tanzania",
        countryCode: "TZ",
        region: "Africa"
      },
      geometry: { type: "Point", coordinates: [39.2833, -6.8235] }
    },

    // -------------------------------------------------------------------------
    // North America
    // -------------------------------------------------------------------------
    {
      type: "Feature",
      properties: {
        id: "los-angeles",
        name: "Los Angeles",
        country: "United States",
        countryCode: "US",
        region: "North America"
      },
      geometry: { type: "Point", coordinates: [-118.2721, 33.7406] }
    },
    {
      type: "Feature",
      properties: {
        id: "long-beach",
        name: "Long Beach",
        country: "United States",
        countryCode: "US",
        region: "North America"
      },
      geometry: { type: "Point", coordinates: [-118.2137, 33.7545] }
    },
    {
      type: "Feature",
      properties: {
        id: "new-york-newark",
        name: "New York / Newark",
        country: "United States",
        countryCode: "US",
        region: "North America"
      },
      geometry: { type: "Point", coordinates: [-74.1449, 40.6688] }
    },
    {
      type: "Feature",
      properties: {
        id: "savannah",
        name: "Savannah",
        country: "United States",
        countryCode: "US",
        region: "North America"
      },
      geometry: { type: "Point", coordinates: [-81.0912, 32.0835] }
    },
    {
      type: "Feature",
      properties: {
        id: "charleston",
        name: "Charleston",
        country: "United States",
        countryCode: "US",
        region: "North America"
      },
      geometry: { type: "Point", coordinates: [-79.9259, 32.7816] }
    },
    {
      type: "Feature",
      properties: {
        id: "houston",
        name: "Houston",
        country: "United States",
        countryCode: "US",
        region: "North America"
      },
      geometry: { type: "Point", coordinates: [-95.2691, 29.7260] }
    },
    {
      type: "Feature",
      properties: {
        id: "vancouver",
        name: "Vancouver",
        country: "Canada",
        countryCode: "CA",
        region: "North America"
      },
      geometry: { type: "Point", coordinates: [-123.1139, 49.2900] }
    },
    {
      type: "Feature",
      properties: {
        id: "montreal",
        name: "Montreal",
        country: "Canada",
        countryCode: "CA",
        region: "North America"
      },
      geometry: { type: "Point", coordinates: [-73.5198, 45.5017] }
    },
    {
      type: "Feature",
      properties: {
        id: "manzanillo-mexico",
        name: "Manzanillo",
        country: "Mexico",
        countryCode: "MX",
        region: "North America"
      },
      geometry: { type: "Point", coordinates: [-104.3188, 19.0540] }
    },

    // -------------------------------------------------------------------------
    // South America
    // -------------------------------------------------------------------------
    {
      type: "Feature",
      properties: {
        id: "santos",
        name: "Santos",
        country: "Brazil",
        countryCode: "BR",
        region: "South America"
      },
      geometry: { type: "Point", coordinates: [-46.3042, -23.9537] }
    },
    {
      type: "Feature",
      properties: {
        id: "buenos-aires",
        name: "Buenos Aires",
        country: "Argentina",
        countryCode: "AR",
        region: "South America"
      },
      geometry: { type: "Point", coordinates: [-58.3654, -34.5975] }
    },
    {
      type: "Feature",
      properties: {
        id: "callao",
        name: "Callao",
        country: "Peru",
        countryCode: "PE",
        region: "South America"
      },
      geometry: { type: "Point", coordinates: [-77.1490, -12.0564] }
    },
    {
      type: "Feature",
      properties: {
        id: "cartagena",
        name: "Cartagena",
        country: "Colombia",
        countryCode: "CO",
        region: "South America"
      },
      geometry: { type: "Point", coordinates: [-75.5144, 10.3997] }
    },
    {
      type: "Feature",
      properties: {
        id: "colon",
        name: "Colon",
        country: "Panama",
        countryCode: "PA",
        region: "South America"
      },
      geometry: { type: "Point", coordinates: [-79.9015, 9.3592] }
    },
    {
      type: "Feature",
      properties: {
        id: "balboa",
        name: "Balboa",
        country: "Panama",
        countryCode: "PA",
        region: "South America"
      },
      geometry: { type: "Point", coordinates: [-79.5630, 8.9500] }
    },

    // -------------------------------------------------------------------------
    // Oceania
    // -------------------------------------------------------------------------
    {
      type: "Feature",
      properties: {
        id: "sydney",
        name: "Sydney",
        country: "Australia",
        countryCode: "AU",
        region: "Oceania"
      },
      geometry: { type: "Point", coordinates: [151.2093, -33.8592] }
    },
    {
      type: "Feature",
      properties: {
        id: "melbourne",
        name: "Melbourne",
        country: "Australia",
        countryCode: "AU",
        region: "Oceania"
      },
      geometry: { type: "Point", coordinates: [144.9116, -37.8322] }
    },
    {
      type: "Feature",
      properties: {
        id: "auckland",
        name: "Auckland",
        country: "New Zealand",
        countryCode: "NZ",
        region: "Oceania"
      },
      geometry: { type: "Point", coordinates: [174.7633, -36.8485] }
    }
  ]
};

// Expose globally for vanilla <script> usage
if (typeof window !== "undefined") {
  window.PORTS_GEOJSON = PORTS_GEOJSON;
}

// ES module export
export { PORTS_GEOJSON };
