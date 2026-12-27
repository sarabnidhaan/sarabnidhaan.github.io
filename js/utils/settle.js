import { SETTLE_RATE } from "../constants.js";

/* Moves value smoothly towards target, at the same speed on slow and fast screens. */
export function settle(value, target, delta_s) {
  return value + (target - value) * (1 - Math.exp(-SETTLE_RATE * delta_s));
}
