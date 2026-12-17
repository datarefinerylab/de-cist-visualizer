import { describe, expect, it } from "vitest";
import type {
  ActiveRetrofitValue,
  PassiveRetrofitValue,
  RetrofittedBuilding
} from "@/models/retrofit";
import {
  ACTIVE_COOLING_RETROFITS,
  ACTIVE_HEATING_RETROFITS,
  DEFAULT_COOLING_RETROFIT,
  DEFAULT_HEATING_RETROFIT,
  DEFAULT_PASSIVE_RETROFIT,
  PASSIVE_RETROFITS
} from "@/models/retrofitOptions";
import {
  buildingRetrofitCost,
  costOf,
  CREDIT_ALLOWANCE,
  remainingCredits,
  selectionRetrofitCost
} from "@/utils/cost";

// Finds an option by its retrofit name.
function active(name: string): ActiveRetrofitValue {
  const option = [
    ...ACTIVE_HEATING_RETROFITS,
    ...ACTIVE_COOLING_RETROFITS
  ].find(r => r.value.name === name);
  if (!option) throw new Error(`No active retrofit ${name}`);
  return option.value;
}
function passive(name: string): PassiveRetrofitValue {
  const option = PASSIVE_RETROFITS.find(r => r.value.name === name);
  if (!option) throw new Error(`No passive retrofit ${name}`);
  return option.value;
}

const defaults = {
  cooling: DEFAULT_COOLING_RETROFIT,
  heating: DEFAULT_HEATING_RETROFIT,
  passive: DEFAULT_PASSIVE_RETROFIT
};

describe("costOf", () => {
  it("returns the cost of a known retrofit", () => {
    expect(costOf("retrofit_heat_pump")).toBe(12);
    expect(costOf("retrofit_dx_airco")).toBe(8);
    expect(costOf("shallow")).toBe(35);
    expect(costOf("deep_limited_inf")).toBe(45);
  });

  it("is free to have no retrofit, and for unknown names", () => {
    expect(costOf(null)).toBe(0);
    expect(costOf(undefined)).toBe(0);
    expect(costOf("not_a_retrofit")).toBe(0);
    // Inherited object properties are not retrofits.
    expect(costOf("toString")).toBe(0);
  });
});

describe("selectionRetrofitCost", () => {
  it("is free for the default selection", () => {
    expect(
      selectionRetrofitCost({ buildingIds: [1, 2, 3], ...defaults }, {})
    ).toBe(0);
  });

  it("charges a heating retrofit per building", () => {
    const selection = {
      buildingIds: [1, 2],
      ...defaults,
      heating: active("retrofit_heat_pump")
    };
    expect(selectionRetrofitCost(selection, {})).toBe(2 * 12);
  });

  it("charges a cooling retrofit per building", () => {
    const selection = {
      buildingIds: [1],
      ...defaults,
      cooling: active("retrofit_dx_airco")
    };
    expect(selectionRetrofitCost(selection, {})).toBe(8);
  });

  it("charges a passive package per building", () => {
    const selection = {
      buildingIds: [1, 2, 3],
      ...defaults,
      passive: passive("shallow")
    };
    expect(selectionRetrofitCost(selection, {})).toBe(3 * 35);
  });

  it("adds up heating, cooling and the passive package", () => {
    const selection = {
      buildingIds: [1, 2, 3],
      cooling: active("retrofit_dx_airco"),
      heating: active("retrofit_heat_pump"),
      passive: passive("deep_limited_inf")
    };
    expect(selectionRetrofitCost(selection, {})).toBe(3 * (8 + 12 + 45));
  });

  it("is free when no building is selected", () => {
    const selection = {
      buildingIds: [],
      cooling: active("retrofit_dx_airco"),
      heating: active("retrofit_heat_pump"),
      passive: passive("shallow")
    };
    expect(selectionRetrofitCost(selection, {})).toBe(0);
  });

  it("refunds the retrofit that a building already has", () => {
    const retrofitted: Record<string, RetrofittedBuilding> = {
      "2": {
        retrofit: {
          passive: { name: "shallow" },
          active: [{ name: "retrofit_heat_pump" }]
        }
      }
    };
    const selection = {
      buildingIds: [1, 2],
      cooling: active("retrofit_dx_airco"),
      heating: active("retrofit_heat_pump"),
      passive: passive("shallow")
    };
    // Two buildings at 55 each, of which building 2 is refunded the 47 it was charged before.
    expect(selectionRetrofitCost(selection, retrofitted)).toBe(2 * 55 - 47);
  });

  it("is negative when resetting an expensive retrofit to the defaults", () => {
    const retrofitted: Record<string, RetrofittedBuilding> = {
      "7": {
        retrofit: { passive: { name: "deep_limited_inf" }, active: [] }
      }
    };
    expect(
      selectionRetrofitCost({ buildingIds: [7], ...defaults }, retrofitted)
    ).toBe(-45);
  });
});

describe("buildingRetrofitCost", () => {
  it("adds the passive package and all active retrofits", () => {
    expect(
      buildingRetrofitCost({
        retrofit: {
          passive: { name: "deep" },
          active: [
            { name: "retrofit_dx_airco" },
            { name: "retrofit_heat_pump" }
          ]
        }
      })
    ).toBe(40 + 8 + 12);
  });

  it("copes with no passive package and no active retrofits", () => {
    expect(
      buildingRetrofitCost({ retrofit: { passive: { name: null } } })
    ).toBe(0);
  });
});

describe("remainingCredits", () => {
  it("is the whole allowance when nothing is retrofitted", () => {
    expect(remainingCredits({})).toBe(CREDIT_ALLOWANCE);
  });

  it("subtracts the cost of all retrofitted buildings", () => {
    const retrofitted: Record<string, RetrofittedBuilding> = {
      "1": { retrofit: { passive: { name: "shallow" }, active: [] } },
      "2": {
        retrofit: {
          passive: { name: null },
          active: [{ name: "retrofit_heat_pump" }]
        }
      }
    };
    expect(remainingCredits(retrofitted)).toBe(CREDIT_ALLOWANCE - 35 - 12);
  });

  it("can be overdrawn", () => {
    expect(
      remainingCredits(
        { "1": { retrofit: { passive: { name: "deep" }, active: [] } } },
        10
      )
    ).toBe(-30);
  });
});
