import type { Position } from "geojson";
import type { BuildingCollection } from "@/models/geo";
import type { PredictionEntry, RetrofittedBuilding } from "@/models/retrofit";
import type { PredictRequest } from "@/utils/predict";
import { requestJson } from "@/api/client";

export { ApiError, requestJson } from "@/api/client";
export { runRequest } from "@/api/request";

const JSON_HEADERS = { "Content-Type": "application/json" };

function userQuery(userId: string): string {
  return `?user_id=${encodeURIComponent(userId)}`;
}

// The buildings that have been retrofitted so far for this user, by building id.
export function fetchRetrofits(
  userId: string
): Promise<Record<string, RetrofittedBuilding> | null> {
  return requestJson(`api/retrofits/${userQuery(userId)}`, {
    method: "GET",
    headers: JSON_HEADERS
  });
}

// The buildings in a square, given the coordinates of its outline.
export function fetchBuildings(
  userId: string,
  coordinates: Position[],
  squareId: number
): Promise<BuildingCollection> {
  return requestJson(`api/buildings/${userQuery(userId)}`, {
    method: "POST",
    body: JSON.stringify({ coordinates, square_id: squareId }),
    headers: JSON_HEADERS
  });
}

// Computes the effect of the retrofits, by building id.
export function predictRetrofits(
  userId: string,
  request: PredictRequest
): Promise<Record<string, PredictionEntry>> {
  return requestJson(`api/predict/${userQuery(userId)}`, {
    method: "POST",
    body: JSON.stringify(request),
    headers: JSON_HEADERS
  });
}

// Removes all retrofits of the user. The response body is `null`.
export function resetRetrofits(userId: string): Promise<null> {
  return requestJson(`api/reset/${userQuery(userId)}`, {
    method: "GET",
    headers: JSON_HEADERS
  });
}
