import type { ActiveRetrofit, RetrofitPackage } from "@/models/retrofit";

// The retrofit options that can be selected in the computation panel.
// NOTE: label/value is required for Quasar to properly populate its components.

// The passive retrofit packages. The first one (no retrofit) is the default.
export const PASSIVE_RETROFITS: RetrofitPackage[] = [
  {
    label: "None",
    value: { name: null, values: {} }
  },
  {
    label: "Shallow",
    value: {
      name: "shallow",
      values: {
        wall: 3.9,
        roof: 4.2,
        floor: 3.1,
        window: 2
      }
    }
  },
  // {
  //   label: "Deep",
  //   value: {
  //     name: "deep",
  //     values: {
  //       wall: 6.2,
  //       roof: 8.3,
  //       floor: 5.7,
  //       window: 3
  //     }
  //   }
  // },
  {
    label: "Deep",
    value: {
      name: "deep_limited_inf",
      values: {
        wall: 6.2,
        roof: 8.3,
        floor: 5.7,
        window: 3,
        inf_rate: 0.0004
      }
    }
  }
];

const NO_COOLING: ActiveRetrofit = {
  label: "None",
  value: { name: "retrofit_no_cooling", retro_type: "cooling" }
};

const NO_HEATING: ActiveRetrofit = {
  label: "None",
  value: { name: "retrofit_no_heating", retro_type: "heating" }
};

const GAS_BOILER: ActiveRetrofit = {
  label: "Gas Boiler",
  value: {
    name: "retrofit_gas_boiler",
    retro_type: "heating",
    params: { boiler_eff: 0.95 }
  }
};

// The active cooling and heating retrofit packages.
export const ACTIVE_COOLING_RETROFITS: ActiveRetrofit[] = [
  NO_COOLING,
  {
    label: "Air Conditioning",
    value: {
      name: "retrofit_dx_airco",
      retro_type: "cooling",
      params: { dx_cop: 4 }
    }
  }
];

export const ACTIVE_HEATING_RETROFITS: ActiveRetrofit[] = [
  NO_HEATING,
  GAS_BOILER,
  {
    label: "Heat Pump",
    value: {
      name: "retrofit_heat_pump",
      retro_type: "heating",
      params: { hp_cop: 5 }
    }
  }
  // {
  //   label: "District Heating",
  //   value: { name: "retrofit_district_heating", retro_type: "heating" }
  // }
];

// The default retrofits. The selected default gets a (Default) label behind it in the UI.
export const DEFAULT_PASSIVE_RETROFIT = PASSIVE_RETROFITS[0]!.value;
export const DEFAULT_COOLING_RETROFIT = NO_COOLING.value;
export const DEFAULT_HEATING_RETROFIT = GAS_BOILER.value;

export const RETROFIT_DEFAULTS = {
  passive: DEFAULT_PASSIVE_RETROFIT,
  cooling: DEFAULT_COOLING_RETROFIT,
  heating: DEFAULT_HEATING_RETROFIT
};
