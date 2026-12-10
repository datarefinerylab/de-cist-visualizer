// For building sanity check violations.
export interface BuildingSanityCheck {
  violated: (building: any) => boolean; // If the function return true, this check was violated.
  message: string; // The message describing the violation.
}
