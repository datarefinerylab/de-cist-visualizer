import { describe, expect, it } from "vitest";
import type { ActiveRetrofitValue } from "@/models/retrofit";
import {
  ACTIVE_COOLING_RETROFITS,
  ACTIVE_HEATING_RETROFITS,
  PASSIVE_RETROFITS,
  RETROFIT_DEFAULTS
} from "@/models/retrofitOptions";
import { buildPredictRequest, isDefaultSelection } from "@/utils/predict";

function active(name: string): ActiveRetrofitValue {
  const option = [
    ...ACTIVE_HEATING_RETROFITS,
    ...ACTIVE_COOLING_RETROFITS
  ].find(r => r.value.name === name);
  if (!option) throw new Error(`No active retrofit ${name}`);
  return option.value;
}

const shallow = PASSIVE_RETROFITS.find(r => r.value.name === "shallow")!.value;

describe("buildPredictRequest", () => {
  it("builds the request body for the selection", () => {
    const request = buildPredictRequest(
      {
        buildingIds: [12, 34],
        passive: shallow,
        cooling: active("retrofit_dx_airco"),
        heating: active("retrofit_heat_pump"),
        squareId: 56
      },
      RETROFIT_DEFAULTS
    );

    expect(request).toEqual({
      buildings: [12, 34],
      r_package: {
        name: "shallow",
        values: { wall: 3.9, roof: 4.2, floor: 3.1, window: 2 }
      },
      r_active: [
        {
          name: "retrofit_dx_airco",
          retro_type: "cooling",
          params: { dx_cop: 4 }
        },
        {
          name: "retrofit_heat_pump",
          retro_type: "heating",
          params: { hp_cop: 5 }
        }
      ],
      square_id: 56
    });
  });

  it("does not send the active retrofits that are the defaults", () => {
    const request = buildPredictRequest(
      {
        buildingIds: [1],
        passive: shallow,
        cooling: RETROFIT_DEFAULTS.cooling,
        heating: active("retrofit_heat_pump"),
        squareId: 3
      },
      RETROFIT_DEFAULTS
    );
    expect(request.r_active.map(r => r.name)).toEqual(["retrofit_heat_pump"]);

    const defaultsOnly = buildPredictRequest(
      {
        buildingIds: [1],
        passive: RETROFIT_DEFAULTS.passive,
        cooling: RETROFIT_DEFAULTS.cooling,
        heating: RETROFIT_DEFAULTS.heating,
        squareId: 3
      },
      RETROFIT_DEFAULTS
    );
    expect(defaultsOnly.r_active).toEqual([]);
    expect(defaultsOnly.r_package.name).toBeNull();
  });

  it("keeps the explicit 'no heating' retrofit, which differs from the default", () => {
    const request = buildPredictRequest(
      {
        buildingIds: [1],
        passive: RETROFIT_DEFAULTS.passive,
        cooling: RETROFIT_DEFAULTS.cooling,
        heating: active("retrofit_no_heating"),
        squareId: undefined
      },
      RETROFIT_DEFAULTS
    );
    expect(request.r_active.map(r => r.name)).toEqual(["retrofit_no_heating"]);
  });

  it("serializes without a square_id when no square is selected", () => {
    const request = buildPredictRequest(
      {
        buildingIds: [5],
        passive: RETROFIT_DEFAULTS.passive,
        cooling: RETROFIT_DEFAULTS.cooling,
        heating: RETROFIT_DEFAULTS.heating,
        squareId: undefined
      },
      RETROFIT_DEFAULTS
    );
    expect(JSON.parse(JSON.stringify(request))).toEqual({
      buildings: [5],
      r_package: { name: null, values: {} },
      r_active: []
    });
  });

  it("keeps square id 0", () => {
    const request = buildPredictRequest(
      {
        buildingIds: [5],
        passive: shallow,
        cooling: RETROFIT_DEFAULTS.cooling,
        heating: RETROFIT_DEFAULTS.heating,
        squareId: 0
      },
      RETROFIT_DEFAULTS
    );
    expect(JSON.parse(JSON.stringify(request)).square_id).toBe(0);
  });
});

describe("isDefaultSelection", () => {
  it("is true for the default retrofits", () => {
    expect(isDefaultSelection(RETROFIT_DEFAULTS, RETROFIT_DEFAULTS)).toBe(true);
  });

  it("is false as soon as one retrofit deviates", () => {
    expect(
      isDefaultSelection(
        { ...RETROFIT_DEFAULTS, passive: shallow },
        RETROFIT_DEFAULTS
      )
    ).toBe(false);
    expect(
      isDefaultSelection(
        { ...RETROFIT_DEFAULTS, cooling: active("retrofit_dx_airco") },
        RETROFIT_DEFAULTS
      )
    ).toBe(false);
    expect(
      isDefaultSelection(
        { ...RETROFIT_DEFAULTS, heating: active("retrofit_heat_pump") },
        RETROFIT_DEFAULTS
      )
    ).toBe(false);
  });
});
