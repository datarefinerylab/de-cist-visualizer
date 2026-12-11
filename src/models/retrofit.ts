// All the possible active retrofits.
export type ActiveRetrofitName =
  | "retrofit_no_heating"
  | "retrofit_no_cooling"
  | "retrofit_dx_airco"
  | "retrofit_gas_boiler"
  | "retrofit_heat_pump"
  | "retrofit_district_heating";

// All the possible passive retrofits.
export type PassiveRetrofitName = "shallow" | "deep" | "deep_limited_inf";

// Possible retrofit output values.
export const RETROFIT_VALUES = ["heat", "cool", "elec", "gas", "co2"] as const;
export type RetrofitValue = (typeof RETROFIT_VALUES)[number];

// Overheating/Underheating are enumerated separately because they have different units/scale compared to the other values and are treated separately.
export const RETROFIT_VALUES_EXTRA = ["over", "under"] as const;
export type RetrofitValueExtra = (typeof RETROFIT_VALUES_EXTRA)[number];

// NOTE: label/value is required for Quasar to properly populate its components.
export interface ActiveRetrofit {
  label: string;
  value: {
    name: ActiveRetrofitName | null;
    retro_type: "heating" | "cooling";
    params?: {
      [key: string]: number;
    };
  };
}

export interface RetrofitPackage {
  label: string;
  value: {
    name: PassiveRetrofitName | null;
    values: {
      wall?: number;
      roof?: number;
      floor?: number;
      window?: number;
      inf_rate?: number;
    };
  };
}

export interface RetrofitResult {
  name: string;
  // A value is `null` when no selected building has data for it.
  selected: Record<RetrofitValue | RetrofitValueExtra, number | null>;
}

export type RetrofitValues = Record<RetrofitValue | RetrofitValueExtra, number>;
export type RetrofitStyle = Record<
  RetrofitValue | RetrofitValueExtra,
  { label: string; color: string; unit?: string }
>;
