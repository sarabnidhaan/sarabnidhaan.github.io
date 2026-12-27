import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { create_label } from "../stage/create_label.js";

const BOARD_HEIGHT = 4;
const BAR_WIDTH = 0.42;
const BAR_SPACING = 0.62;
const BAR_FLOOR = 0.4;

/*
  Returns a standing dashboard for one role. bars is a list of { height, is_forecast }; the heights are made up.
  It stands on y = 0. Forecast bars are light blue, and the word on the board uses the same colour.
*/
export function create_role_dashboard(role, width, bars) {
  const dashboard = new THREE.Group();
  const frame = create_block(width, BOARD_HEIGHT, 0.3, COLOURS.silver, true);
  frame.position.y = BOARD_HEIGHT / 2;
  const screen = create_block(width - 0.3, BOARD_HEIGHT - 0.3, 0.1, COLOURS.board);
  screen.position.set(0, BOARD_HEIGHT / 2, 0.14);
  const title = create_label(role, COLOURS.white, 0.31, true);
  title.position.set(0, 3.45, 0.24);
  const forecast_name = create_label("with forecast", COLOURS.teal_light, 0.27, true);
  forecast_name.position.set(0, 2.98, 0.24);
  dashboard.add(frame, screen, title, forecast_name);

  bars.forEach(({ height, is_forecast }, index) => {
    const bar = create_block(BAR_WIDTH, height, 0.24, is_forecast ? COLOURS.teal_light : COLOURS.gold);
    bar.position.set((index - (bars.length - 1) / 2) * BAR_SPACING, BAR_FLOOR + height / 2, 0.3);
    dashboard.add(bar);
  });
  return dashboard;
}
