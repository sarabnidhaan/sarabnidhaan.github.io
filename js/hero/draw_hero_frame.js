import { COLOURS, HERO_BAR_COUNT, HERO_CROSSING_MS, HERO_ROWS_PER_TABLE, HERO_SILVER_TABLE_COUNT, RECORD_SIZE_PX } from "../constants.js";
import { smooth_step } from "../utils/smooth_step.js";

const ZONE_COUNT = 5;
const DASHBOARD_BARS = [0.3, 0.5, 0.42, 0.7];

/*
  Draws one frame of the flat picture: records leave three data sources, are scattered in bronze, line up
  as several silver tables and join into one stream that builds a gold chart. The last fifth of the width shows a dashboard.
  Inputs: canvas context, width and height in css pixels, records, elapsed time.
*/
export function draw_hero_frame(context, width, height, records, elapsed_ms) {
  const zone = width / ZONE_COUNT;
  const tables_top = height * 0.14;
  const table_gap = height * 0.23;
  const heading_height = height * 0.08;
  const row_gap = height * 0.055;
  const floor_y = height * 0.78;
  const silver_right = zone * 2.86;
  const gold_left = zone * 3.14;
  const bar_slot = (zone * 0.78) / HERO_BAR_COUNT;
  const base_top = floor_y - height * 0.03;
  const record_size = Math.min(RECORD_SIZE_PX, width / 60);

  context.clearRect(0, 0, width, height);

  context.fillStyle = COLOURS.slate;
  for (const top_share of [0.14, 0.37, 0.6]) {
    context.fillRect(zone * 0.25, height * top_share, zone * 0.5, height * 0.18);
  }

  const board_top = height * 0.2;
  const board_height = floor_y - board_top;
  context.fillStyle = COLOURS.board;
  context.fillRect(zone * 4.08, board_top, zone * 0.84, board_height);
  context.fillStyle = COLOURS.gold;
  DASHBOARD_BARS.forEach((bar_share, index) => {
    const bar_height = board_height * bar_share;
    context.fillRect(zone * (4.2 + index * 0.17), floor_y - height * 0.03 - bar_height, zone * 0.11, bar_height);
  });

  /* Tables are listed from bottom to top. */
  const top_table = HERO_SILVER_TABLE_COUNT - 1;
  const table_tops = Array.from({ length: HERO_SILVER_TABLE_COUNT }, (unused, table) => tables_top + (top_table - table) * table_gap);
  context.fillStyle = COLOURS.silver;
  for (const table_top of table_tops) context.fillRect(zone * 2.1, table_top, zone * 0.76, heading_height);

  /* The bars stand on one shared base, so gold reads as a single chart. */
  context.fillStyle = COLOURS.gold;
  context.fillRect(gold_left, base_top, zone * 0.78, floor_y - base_top);
  const bar_tops = Array.from({ length: HERO_BAR_COUNT }, (unused, index) => base_top - height * (0.07 + index * 0.1));
  bar_tops.forEach((bar_top, index) => {
    context.fillRect(gold_left + bar_slot * (index + 0.12), bar_top, bar_slot * 0.76, base_top - bar_top);
  });

  for (const record of records) {
    const share = (elapsed_ms / HERO_CROSSING_MS + record.start_share) % 1;
    const order = smooth_step(0.3, 0.42, share);
    const disorder = 1 - order;
    const x = zone * (0.6 + share * 3.4) + record.scattered_x * zone * 0.4 * disorder;
    const joined = smooth_step(silver_right, gold_left, x);
    const silver_y = table_tops[record.table] + heading_height + row_gap * (record.row + 0.7);
    const gold_row = (top_table - record.table) * HERO_ROWS_PER_TABLE + record.row;
    const gold_y = height * (0.38 + gold_row * 0.035);
    /* The stream passes over the shorter bars and lands on the first that is tall enough. */
    const landing_bar = bar_tops.findIndex((bar_top) => bar_top < gold_y);
    if (x > gold_left + bar_slot * (landing_bar + 0.5)) continue;

    const row_y = silver_y + (gold_y - silver_y) * joined;
    const drift = Math.sin(share * 30 + record.turn * 4) * height * 0.03;
    const scattered_y = height * (0.12 + record.scattered_y * 0.62) + drift;
    const y = scattered_y * disorder + row_y * order;
    const size = record_size * (record.scale * disorder + order);

    context.save();
    context.translate(x, y);
    context.rotate((record.turn + share * 12) * disorder);
    context.fillStyle = COLOURS.silver;
    if (x < zone * 2) context.fillStyle = COLOURS.bronze;
    if (joined > 0.5) context.fillStyle = COLOURS.gold;
    context.fillRect(-size / 2, -size / 2, size, size);
    context.restore();
  }
}
