import { expect, type Page, type Route } from "@playwright/test";
import {
  BOUNDARIES,
  BUILDING_ID,
  PNG,
  PREDICTION,
  SQUARES,
  STYLE,
  buildings
} from "./fixtures";

export interface MockOptions {
  // The backend currently sends JSON strings inside the JSON (double encoded), and will send plain objects.
  encoding: "double-encoded" | "plain";
  // Make these endpoints fail with a 500.
  failing?: ("buildings" | "predict")[];
}

export interface MockState {
  // The bodies of the requests that the backend received.
  buildingsRequests: unknown[];
  predictRequests: unknown[];
  // Requests that nothing was mocked for. The test fails if there are any.
  unexpected: string[];
  // Messages of console errors and uncaught page errors.
  errors: string[];
}

// Mocks the backend and everything else that is not served by the app itself, by request routing.
export async function mockBackend(
  page: Page,
  baseURL: string,
  options: MockOptions
): Promise<MockState> {
  const state: MockState = {
    buildingsRequests: [],
    predictRequests: [],
    unexpected: [],
    errors: []
  };
  let predicted = false;

  const body = (data: unknown) =>
    options.encoding === "double-encoded" ? JSON.stringify(data) : data;
  const json = (route: Route, data: unknown, status = 200) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data)
    });

  page.on("console", message => {
    if (message.type() === "error") state.errors.push(message.text());
  });
  page.on("pageerror", error => state.errors.push(error.message));

  // Everything that is not the app itself, such as map tiles, must not be requested.
  const appOrigin = new URL(baseURL).origin;
  await page.route(
    url => url.origin !== appOrigin && url.protocol.startsWith("http"),
    route => {
      state.unexpected.push(route.request().url());
      return route.abort();
    }
  );

  await page.route("**/minimal.json", route => json(route, STYLE));
  await page.route("**/fonts/**", route =>
    route.fulfill({ contentType: "application/x-protobuf", body: "" })
  );
  await page.route("**/roffa_grid_gwrf_combined_wgs84_fixed.geojson", route =>
    json(route, SQUARES)
  );
  await page.route("**/roffa_boundaries_wgs84_geoman_edit.geojson", route =>
    json(route, BOUNDARIES)
  );

  await page.route("**/api/**", async route => {
    const request = route.request();
    const { pathname } = new URL(request.url());

    if (pathname.endsWith("/api/retrofits/")) {
      return json(route, body({}));
    }
    if (pathname.endsWith("/api/idf/")) {
      return route.fulfill({ contentType: "image/png", body: PNG });
    }
    if (pathname.endsWith("/api/buildings/")) {
      state.buildingsRequests.push(request.postDataJSON());
      if (options.failing?.includes("buildings")) {
        return json(route, { detail: "Buildings are unavailable" }, 500);
      }
      return json(route, body(buildings(predicted)));
    }
    if (pathname.endsWith("/api/predict/")) {
      state.predictRequests.push(request.postDataJSON());
      if (options.failing?.includes("predict")) {
        return json(route, { detail: "The prediction failed" }, 500);
      }
      predicted = true;
      return json(route, body(PREDICTION));
    }

    state.unexpected.push(request.url());
    return json(route, { detail: "Not mocked" }, 404);
  });

  return state;
}

// Clicks the square in the middle of the map, until the app asks the backend for its buildings.
export async function clickSquare(page: Page, state: MockState) {
  const canvas = page.locator(".maplibregl-canvas");
  await expect(canvas).toBeVisible();
  await expect(async () => {
    await canvas.click();
    expect(state.buildingsRequests.length).toBeGreaterThan(0);
  }).toPass({ timeout: 60_000 });
}

// Waits until the map stops moving, by waiting for its picture to stay the same.
export async function waitForMapToSettle(page: Page) {
  const map = page.locator(".maplibregl-map");
  let previous = "";
  let stable = 0;
  await expect(async () => {
    const picture = (await map.screenshot()).toString("base64");
    stable = picture === previous ? stable + 1 : 0;
    previous = picture;
    expect(stable).toBeGreaterThanOrEqual(2);
  }).toPass({ timeout: 60_000, intervals: [500] });
}

// Selects the building in the middle of the map, which is visible once the map has zoomed in on the square.
export async function clickBuilding(page: Page) {
  const canvas = page.locator(".maplibregl-canvas");
  const chip = page.locator(".q-chip", { hasText: String(BUILDING_ID) });
  await expect(async () => {
    await canvas.click();
    await expect(chip).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 60_000 });
}
