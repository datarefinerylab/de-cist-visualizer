import type {
  ActiveRetrofitName,
  ActiveRetrofitValue,
  PassiveRetrofitName,
  PassiveRetrofitValue,
  RetrofittedBuilding
} from "@/models/retrofit";

// Maximum credits that a participant is allowed to spend.
export const CREDIT_ALLOWANCE = 1000;

// Cost map for the retrofits.
export const RETROFIT_COST_MAP: Record<
  ActiveRetrofitName | PassiveRetrofitName,
  number
> = {
  retrofit_no_cooling: 0,
  retrofit_no_heating: 0,
  retrofit_dx_airco: 8,
  retrofit_gas_boiler: 0,
  retrofit_heat_pump: 12,
  retrofit_district_heating: 3,
  shallow: 35,
  deep: 40,
  deep_limited_inf: 45
};

// Get the cost of a single retrofit by name. Unknown retrofits, and no retrofit at all (`null`), cost nothing.
export function costOf(name: string | null | undefined): number {
  if (name == null || !Object.hasOwn(RETROFIT_COST_MAP, name)) return 0;
  return (RETROFIT_COST_MAP as Record<string, number>)[name] ?? 0;
}

// Get the retrofit cost for a single building, given its retrofit information.
export function buildingRetrofitCost(building: RetrofittedBuilding): number {
  let cost = costOf(building.retrofit.passive.name);
  for (const act of building.retrofit.active ?? []) {
    cost += costOf(act.name);
  }
  return cost;
}

// Get the remaining spendable credits, given the buildings that have been retrofitted so far.
export function remainingCredits(
  retrofitted: Record<string, RetrofittedBuilding>,
  allowance = CREDIT_ALLOWANCE
): number {
  let spent = 0;
  for (const building of Object.values(retrofitted)) {
    spent += buildingRetrofitCost(building);
  }
  return allowance - spent;
}

export interface RetrofitSelection {
  buildingIds: number[];
  cooling: ActiveRetrofitValue;
  heating: ActiveRetrofitValue;
  passive: PassiveRetrofitValue;
}

// Gets the cost of applying the selected retrofits to the selected buildings. Buildings that already have a retrofit
// are refunded for it, because the new selection replaces it. The result is negative if that is a net refund.
export function selectionRetrofitCost(
  selection: RetrofitSelection,
  retrofitted: Record<string, RetrofittedBuilding>
): number {
  const costPerBuilding =
    costOf(selection.cooling.name) +
    costOf(selection.heating.name) +
    costOf(selection.passive.name);

  let cost = selection.buildingIds.length * costPerBuilding;
  for (const id of selection.buildingIds) {
    const existing = retrofitted[id];
    if (existing) cost -= buildingRetrofitCost(existing);
  }
  return cost;
}
