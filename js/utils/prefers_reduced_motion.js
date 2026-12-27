/* Returns true when the visitor's system asks for less motion. */
export function prefers_reduced_motion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
