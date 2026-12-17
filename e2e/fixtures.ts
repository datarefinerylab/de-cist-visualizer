import type { FeatureCollection, Polygon } from "geojson";

// The map is centered on this point (see IndexPage.vue). The fixtures are laid out around it, so that clicking in the
// middle of the map hits the square, and after zooming in the first building.
export const CENTER = { lng: 4.462456, lat: 51.926517 };

function box(
  lng: number,
  lat: number,
  halfLng: number,
  halfLat: number
): Polygon {
  return {
    type: "Polygon",
    coordinates: [
      [
        [lng - halfLng, lat - halfLat],
        [lng + halfLng, lat - halfLat],
        [lng + halfLng, lat + halfLat],
        [lng - halfLng, lat + halfLat],
        [lng - halfLng, lat - halfLat]
      ]
    ]
  };
}

// A trimmed map style, without the external tile sources.
export const STYLE = {
  version: 8,
  glyphs: "/fonts/{fontstack}/{range}.pbf",
  sources: {},
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#f8f4f0" }
    }
  ]
};

// The social feature squares. The index of a square is its id.
export const SQUARES: FeatureCollection<Polygon> = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { avg_gas_consumption_mu: 1500 },
      geometry: box(CENTER.lng, CENTER.lat, 0.004, 0.0025)
    },
    {
      type: "Feature",
      properties: { avg_gas_consumption_mu: 900 },
      geometry: box(CENTER.lng + 0.01, CENTER.lat, 0.004, 0.0025)
    }
  ]
};

export const BOUNDARIES: FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { id: 1, shape: "Polygon", buurtnaam: "Testbuurt" },
      geometry: box(CENTER.lng, CENTER.lat, 0.02, 0.01)
    }
  ]
};

export const BUILDING_ID = 101;

function buildingProperties(retrofitted: boolean) {
  return {
    archetype: 3,
    total_floor_area: 120,
    ground_floor_area: 60,
    pp_ht_floor: 2.7,
    compact_ratio: 1.2,
    adiab_wall_area: 0,
    has_retrofit: retrofitted,
    retrofit_details: retrofitted
      ? JSON.stringify({
          passive: { name: "none" },
          active: [{ name: "retrofit_heat_pump" }]
        })
      : null,
    init_heat: 100,
    init_cool: 5,
    init_elec: 30,
    init_gas: 80,
    init_co2: 20,
    init_over: 1000,
    init_under: 2000,
    pred_heat: retrofitted ? 40 : 0,
    pred_cool: retrofitted ? 6 : 0,
    pred_elec: retrofitted ? 45 : 0,
    pred_gas: retrofitted ? 0 : 0,
    pred_co2: retrofitted ? 10 : 0,
    pred_over: retrofitted ? 1100 : 0,
    pred_under: retrofitted ? 500 : 0
  };
}

// What `api/buildings/` returns for the first square.
export function buildings(retrofitted: boolean): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        id: BUILDING_ID,
        properties: buildingProperties(retrofitted),
        geometry: box(CENTER.lng, CENTER.lat, 0.00015, 0.0001)
      },
      {
        type: "Feature",
        id: 102,
        properties: buildingProperties(false),
        geometry: box(CENTER.lng + 0.0005, CENTER.lat, 0.00015, 0.0001)
      }
    ]
  };
}

// What `api/predict/` returns when the heat pump is applied to the building.
export const PREDICTION = {
  [BUILDING_ID]: {
    retrofit: {
      passive: { name: null },
      active: [{ name: "retrofit_heat_pump" }]
    },
    square_id: 0
  }
};

// A 1x1 transparent PNG, for the building image.
export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64"
);
