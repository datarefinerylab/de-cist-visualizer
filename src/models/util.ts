import type { BuildingProperties } from "@/models/geo";

// For building sanity check violations.
export interface BuildingSanityCheck {
  violated: (building: BuildingProperties | undefined) => boolean; // If the function return true, this check was violated.
  message: string; // The message describing the violation.
}
