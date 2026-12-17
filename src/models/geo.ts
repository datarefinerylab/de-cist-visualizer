// Types for the GeoJSON data that the page works with.
// NOTE: `geojson` is the type package that maplibre-gl itself depends on.
import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
  Polygon
} from "geojson";

// The properties the backend injects into the building features. Only the properties that the frontend reads are listed.
// NOTE: `retrofit_details` is a JSON-encoded string, even though the rest of the response is not.
export interface BuildingProperties {
  total_floor_area?: number | null;
  ground_floor_area?: number | null;
  pp_ht_floor?: number | null;
  compact_ratio?: number | null;
  adiab_wall_area?: number | null;
  archetype?: number | null;
  has_retrofit?: boolean;
  retrofit_details?: string;
  [key: string]: unknown;
}

export type BuildingCollection = FeatureCollection<
  Geometry,
  BuildingProperties
>;

// A social feature square. The properties are the social feature values, keyed by `SocialFeature["value"]["name"]`.
export type SquareFeature = Feature<Polygon, Record<string, unknown>>;
export type SquareCollection = FeatureCollection<
  Polygon,
  Record<string, unknown>
>;

export const emptyFeatureCollection = <
  P = GeoJsonProperties
>(): FeatureCollection<Geometry, P> => ({
  type: "FeatureCollection",
  features: []
});
