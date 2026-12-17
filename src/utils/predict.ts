import type {
  ActiveRetrofitValue,
  PassiveRetrofitValue
} from "@/models/retrofit";

// The body of the `POST api/predict/` request. See backend for the Pydantic models used.
export interface PredictRequest {
  buildings: number[];
  r_package: PassiveRetrofitValue;
  r_active: ActiveRetrofitValue[];
  // This is simply for some rudimentary backtracking of which square a retrofitted building is in.
  square_id: number | undefined;
}

export interface PredictSelection {
  buildingIds: number[];
  passive: PassiveRetrofitValue;
  cooling: ActiveRetrofitValue;
  heating: ActiveRetrofitValue;
  squareId: number | undefined;
}

export interface RetrofitDefaults {
  passive: PassiveRetrofitValue;
  cooling: ActiveRetrofitValue;
  heating: ActiveRetrofitValue;
}

// Builds the prediction request from the current selection.
export function buildPredictRequest(
  selection: PredictSelection,
  defaults: RetrofitDefaults
): PredictRequest {
  return {
    buildings: selection.buildingIds,
    r_package: selection.passive,
    // NOTE: The API backend passes this as a no-op to the prediction backend, if it is not sent.
    r_active: [selection.cooling, selection.heating].filter(
      r => r.name != defaults.heating.name && r.name != defaults.cooling.name
    ),
    square_id: selection.squareId
  };
}

// True if the selection does not deviate from the defaults, i.e. it resets the retrofits of the buildings.
export function isDefaultSelection(
  selection: Pick<PredictSelection, "passive" | "cooling" | "heating">,
  defaults: RetrofitDefaults
): boolean {
  return (
    selection.passive.name === defaults.passive.name &&
    selection.cooling.name === defaults.cooling.name &&
    selection.heating.name === defaults.heating.name
  );
}
