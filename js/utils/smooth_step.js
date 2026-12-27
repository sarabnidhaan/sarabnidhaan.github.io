/* Returns 0 below start, 1 above end, and an eased value between them. */
export function smooth_step(start, end, value) {
  const share = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return share * share * (3 - 2 * share);
}
