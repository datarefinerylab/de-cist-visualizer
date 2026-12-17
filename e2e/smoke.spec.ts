import { expect, test } from "@playwright/test";
import {
  clickBuilding,
  clickSquare,
  mockBackend,
  waitForMapToSettle
} from "./backend";
import { BUILDING_ID } from "./fixtures";

const encodings = ["double-encoded", "plain"] as const;

for (const encoding of encodings) {
  test(`select a square and a building, pick a retrofit and see the cost (${encoding} backend)`, async ({
    page,
    baseURL
  }) => {
    const state = await mockBackend(page, baseURL!, { encoding });
    await page.goto("/");

    // Select the square, which loads its buildings.
    await clickSquare(page, state);
    expect(state.buildingsRequests[0]).toMatchObject({ square_id: 0 });

    // Select the building. This opens the computation panel.
    await waitForMapToSettle(page);
    await clickBuilding(page);
    await expect(page.getByText("Choose Heating Retrofit")).toBeVisible();
    await expect(page.getByText("Archetype: Terraced House")).toBeVisible();

    // The defaults are free.
    const credits = page.locator(".text-h4").filter({ hasText: /^\d+$/ });
    await expect(credits).toHaveText("1000");

    // Pick one retrofit option: the cost figure shows up.
    await page.getByRole("radio", { name: "Heat Pump" }).click();
    await expect(page.locator(".text-h6", { hasText: /^-12$/ })).toBeVisible();

    // Apply it. The prediction request has the selection, and the buildings are reloaded.
    await page.getByRole("button", { name: "Apply Retrofit" }).click();
    await expect(
      page.getByText(`Computation successfully finished for: ${BUILDING_ID}`)
    ).toBeVisible();
    expect(state.predictRequests).toHaveLength(1);
    expect(state.predictRequests[0]).toMatchObject({
      buildings: [BUILDING_ID],
      r_package: { name: null },
      r_active: [{ name: "retrofit_heat_pump" }],
      square_id: 0
    });

    // The credits are spent and the predicted values are shown.
    await expect(credits).toHaveText("988");
    await expect(page.getByRole("row", { name: /^After/ })).toContainText(
      "40.00"
    );

    expect(state.unexpected).toEqual([]);
    expect(state.errors).toEqual([]);
  });
}

test("shows an error when the buildings cannot be loaded", async ({
  page,
  baseURL
}) => {
  const state = await mockBackend(page, baseURL!, {
    encoding: "plain",
    failing: ["buildings"]
  });
  await page.goto("/");

  await clickSquare(page, state);

  await expect(
    page.getByText(/Loading buildings failed: 500 Buildings are unavailable/)
  ).toBeVisible();
  // The page is still alive, and nothing was selected.
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  expect(state.unexpected).toEqual([]);
  expect(
    state.errors.filter(e => e.includes("Cannot read") || e.includes("JSON"))
  ).toEqual([]);
});

test("shows an error when the prediction fails", async ({ page, baseURL }) => {
  const state = await mockBackend(page, baseURL!, {
    encoding: "plain",
    failing: ["predict"]
  });
  await page.goto("/");

  await clickSquare(page, state);
  await waitForMapToSettle(page);
  await clickBuilding(page);
  await page.getByRole("radio", { name: "Heat Pump" }).click();
  await page.getByRole("button", { name: "Apply Retrofit" }).click();

  await expect(
    page.getByText(/Retrofit computation failed: 500 The prediction failed/)
  ).toBeVisible();
  // Nothing was spent, and the button can be used again.
  await expect(
    page.locator(".text-h4").filter({ hasText: /^\d+$/ })
  ).toHaveText("1000");
  await expect(
    page.getByRole("button", { name: "Apply Retrofit" })
  ).toBeEnabled();
  expect(state.unexpected).toEqual([]);
});
