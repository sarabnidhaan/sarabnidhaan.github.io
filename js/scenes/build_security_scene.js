import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_label } from "../stage/create_label.js";
import { create_labelled_block } from "../stage/create_labelled_block.js";
import { create_project_stage } from "../stage/create_project_stage.js";
import { show_amount } from "../stage/show_amount.js";

/* Made-up people. The first two columns are personal details, the last decides who may see the row. */
const ROWS = [
  ["Asha", "asha@mail", "West"],
  ["Ben", "ben@mail", "East"],
  ["Carla", "carla@mail", "West"],
  ["Dev", "dev@mail", "East"],
];
const VISIBLE_REGION = "West";
const REGION_COLUMN = 2;
const COLUMN_SPACING = 2.7;
const ROW_SPACING = 0.95;
const TOP_ROW_Y = 3.3;

/* A table loses its readable personal details, then the rows this viewer is not allowed to see. */
export function build_security_scene(host) {
  const { root, run, read_step } = create_project_stage(host);

  const cells = [];
  ROWS.forEach((row, row_index) => {
    row.forEach((text, column_index) => {
      const is_personal = column_index !== REGION_COLUMN;
      const place = [(column_index - 1) * COLUMN_SPACING, TOP_ROW_Y - row_index * ROW_SPACING, 0];
      const size = { width: 2.5, height: 0.76, depth: 0.5, text_size: 0.36 };
      const plain = create_labelled_block({ ...size, colour: is_personal ? COLOURS.white : COLOURS.gold, text, text_colour: COLOURS.ink });
      const masked = is_personal
        ? create_labelled_block({ ...size, colour: COLOURS.teal_dark, text: "• • • • •", text_colour: COLOURS.white })
        : null;
      for (const block of [plain, masked]) {
        if (!block) continue;
        block.position.set(...place);
        root.add(block);
      }
      cells.push({ plain, masked, is_allowed: row[REGION_COLUMN] === VISIBLE_REGION });
    });
  });

  const labels = ["Readable by anyone", "Personal details masked", `What the ${VISIBLE_REGION} team sees`].map((text) => {
    const holder = new THREE.Group();
    holder.add(create_label(text, COLOURS.white, 0.46));
    holder.position.set(0, 4.35, 0);
    root.add(holder);
    return holder;
  });

  run((delta_s) => {
    const step = read_step();
    for (const { plain, masked, is_allowed } of cells) {
      const is_row_visible = step < 2 || is_allowed;
      show_amount(plain, is_row_visible && (step === 0 || !masked), delta_s);
      if (masked) show_amount(masked, is_row_visible && step >= 1, delta_s);
    }
    labels.forEach((label, index) => show_amount(label, step === index, delta_s));
  });
}
