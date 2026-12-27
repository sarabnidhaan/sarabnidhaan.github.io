import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { settle } from "../utils/settle.js";

const REFRESH_SECONDS = 2.4;
/* Heights are made up. They only show that the dashboard refreshes. The last bar is the forecast. */
const BAR_HEIGHTS = [
  [0.9, 1.4, 1.1, 1.7, 2.0],
  [1.2, 1.0, 1.6, 1.4, 2.2],
  [0.8, 1.5, 1.3, 1.9, 2.1],
];
const BAR_FLOOR = 0.35;

/*
  Returns { dashboard, refresh }. The dashboard is 4 units wide, 4 high and stands on y = 0.
  Call refresh(delta_s, moving_s) on every frame to move its bars.
*/
export function create_hero_dashboard() {
  const dashboard = new THREE.Group();
  const frame = create_block(4, 4, 0.3, COLOURS.silver, true);
  frame.position.y = 2;
  const screen = create_block(3.7, 3.7, 0.1, COLOURS.board);
  screen.position.set(0, 2, 0.14);
  dashboard.add(frame, screen);

  [COLOURS.gold, COLOURS.silver, COLOURS.teal_light].forEach((colour, index) => {
    const tile = create_block(0.98, 0.55, 0.12, colour);
    tile.position.set((index - 1) * 1.14, 3.35, 0.24);
    dashboard.add(tile);
  });

  const bars = BAR_HEIGHTS[0].map((height, index) => {
    const is_forecast = index === BAR_HEIGHTS[0].length - 1;
    const bar = create_block(0.48, 1, 0.24, is_forecast ? COLOURS.teal_light : COLOURS.gold, !is_forecast);
    bar.position.set((index - 2) * 0.66, 0, 0.3);
    bar.scale.y = height;
    dashboard.add(bar);
    return bar;
  });

  function refresh(delta_s, moving_s) {
    const heights = BAR_HEIGHTS[Math.floor(moving_s / REFRESH_SECONDS) % BAR_HEIGHTS.length];
    bars.forEach((bar, index) => {
      bar.scale.y = settle(bar.scale.y, heights[index], delta_s);
      bar.position.y = BAR_FLOOR + bar.scale.y / 2;
    });
  }

  return { dashboard, refresh };
}
