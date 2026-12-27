import { COLOURS, HERO_CROSSING_MS, LANE_COUNT, RECORD_SIZE_PX } from "../constants.js";
import { smooth_step } from "../utils/smooth_step.js";

const ZONE_COUNT = 5;
const DASHBOARD_BARS = [0.3, 0.5, 0.42, 0.7];

/*
  Draws one frame of the flat picture: records leave three data sources, are scattered in bronze, line up
  in silver and land on their bar in gold. The last fifth of the width shows a dashboard.
  Inputs: canvas context, width and height in css pixels, records, elapsed time.
*/
export function draw_hero_frame(context, width, height, records, elapsed_ms) {
  const zone = width / ZONE_COUNT;
  const lane_top = height * 0.2;
  const lane_gap = (height * 0.5) / (LANE_COUNT - 1);
  const floor_y = height * 0.78;
  const bars_left = zone * 3.08;
  const bar_slot = (zone * 0.86) / LANE_COUNT;
  const record_size = Math.min(RECORD_SIZE_PX, width / 60);

  context.clearRect(0, 0, width, height);

  context.fillStyle = COLOURS.slate;
  for (const top_share of [0.14, 0.37, 0.6]) {
    context.fillRect(zone * 0.25, height * top_share, zone * 0.5, height * 0.18);
  }

  const board_height = floor_y - lane_top;
  context.fillStyle = COLOURS.board;
  context.fillRect(zone * 4.08, lane_top, zone * 0.84, board_height);
  context.fillStyle = COLOURS.gold;
  DASHBOARD_BARS.forEach((bar_share, index) => {
    const bar_height = board_height * bar_share;
    context.fillRect(zone * (4.2 + index * 0.17), floor_y - height * 0.03 - bar_height, zone * 0.11, bar_height);
  });

  /* The lowest lane feeds the first and shortest bar, so records pass over the shorter bars. */
  for (let lane = 0; lane < LANE_COUNT; lane += 1) {
    const bar_x = bars_left + (LANE_COUNT - 1 - lane) * bar_slot;
    const bar_top = lane_top + lane * lane_gap;
    context.fillRect(bar_x, bar_top, bar_slot * 0.72, floor_y - bar_top);
  }

  for (const record of records) {
    const share = (elapsed_ms / HERO_CROSSING_MS + record.start_share) % 1;
    const bar_x = bars_left + (LANE_COUNT - 1 - record.lane) * bar_slot;
    const order = smooth_step(0.3, 0.48, share);
    const disorder = 1 - order;
    const x = zone * (0.6 + share * 3.4) + record.scattered_x * zone * 0.4 * disorder;
    if (x > bar_x) continue;

    const lane_y = lane_top + record.lane * lane_gap + record_size / 2;
    const drift = Math.sin(share * 30 + record.turn * 4) * height * 0.03;
    const scattered_y = height * (0.12 + record.scattered_y * 0.62) + drift;
    const y = scattered_y * disorder + lane_y * order;
    const size = record_size * (record.scale * disorder + order);

    context.save();
    context.translate(x, y);
    context.rotate((record.turn + share * 12) * disorder);
    context.fillStyle = COLOURS.silver;
    if (x < zone * 2) context.fillStyle = COLOURS.bronze;
    if (x > zone * 3) context.fillStyle = COLOURS.gold;
    context.fillRect(-size / 2, -size / 2, size, size);
    context.restore();
  }
}
