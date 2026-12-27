import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { create_label } from "../stage/create_label.js";
import { create_labelled_block } from "../stage/create_labelled_block.js";
import { create_project_stage } from "../stage/create_project_stage.js";
import { show_amount } from "../stage/show_amount.js";
import { settle } from "../utils/settle.js";
import { create_hero_dashboard } from "./create_hero_dashboard.js";

/* Where each kind of project data floats at the start. In later steps they stack up on the left. */
const SOURCES = [
  { text: "Labour", loose: [-3.1, 3.7, -0.6], tilt: 0.25 },
  { text: "Supply", loose: [0.2, 4.1, -1.2], tilt: -0.18 },
  { text: "Equipment", loose: [3, 3.1, -0.4], tilt: 0.2 },
  { text: "Cost", loose: [-2.4, 1.1, 1.2], tilt: -0.22 },
];
const HIDDEN_PLACES = [[-0.2, 1.9, 0.6], [1.7, 1.1, 1.4], [3.6, 1.2, 0.8]];
const STACK_X = -3.6;
const LAKE_X = -0.45;
const DASHBOARD_X = 2.95;
const DASHBOARD_SIZE = 0.76;
const PIPE_HEIGHT = 1;
const RECORDS_PER_PIPE = 3;
const RECORD_SPEED = 0.5;

/* Scattered gas pipeline project data is stacked, piped into the EDL, hidden data surfaces, and a dashboard shows it all. */
export function build_gas_scene(host) {
  const { root, run, read_step } = create_project_stage(host);

  const sources = SOURCES.map(({ text, loose, tilt }, index) => {
    const source = create_labelled_block({
      width: 2.1, height: 0.8, depth: 0.9, colour: COLOURS.silver, text, text_colour: COLOURS.ink, text_size: 0.38, is_metal: true,
    });
    source.position.set(...loose);
    root.add(source);
    return { source, loose, tilt, stacked: [STACK_X, 0.42 + index * 0.88, 0.4] };
  });

  const hidden_items = HIDDEN_PLACES.map((loose, index) => {
    const item = create_labelled_block({
      width: 0.75, height: 0.75, depth: 0.75, colour: COLOURS.slate, text: "?", text_colour: COLOURS.white, text_size: 0.5,
    });
    item.position.set(...loose);
    root.add(item);
    return { item, loose, found: [LAKE_X + (index - 1) * 0.9, 2.75, 0.4] };
  });
  const dim_colour = new THREE.Color(COLOURS.slate);
  const found_colour = new THREE.Color(COLOURS.teal_dark);

  const lake = new THREE.Group();
  [["Bronze", COLOURS.bronze], ["Silver", COLOURS.silver], ["Gold", COLOURS.gold]].forEach(([text, colour], index) => {
    const layer = create_labelled_block({ width: 2.1, height: 0.62, depth: 1.8, colour, text, text_colour: COLOURS.ink, text_size: 0.34, is_metal: true });
    layer.position.y = 0.33 + index * 0.68;
    lake.add(layer);
  });
  lake.position.set(LAKE_X, 0, 0.4);
  root.add(lake);

  const [lake_label, hidden_label, dashboard_label] = [
    ["EDL", LAKE_X, 2.65],
    ["Hidden data found", LAKE_X, 3.75],
    ["Power BI", DASHBOARD_X, 3.7],
  ].map(([text, x, y]) => {
    const holder = new THREE.Group();
    holder.add(create_label(text, COLOURS.white, 0.42));
    holder.position.set(x, y, 0.4);
    root.add(holder);
    return holder;
  });

  /* Clear pipes, so the records can be seen moving inside. */
  function create_pipe(start_x, end_x) {
    const pipe = new THREE.Group();
    const length = end_x - start_x;
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, length, 32, 1, true),
      new THREE.MeshStandardMaterial({ color: COLOURS.silver, transparent: true, opacity: 0.4, roughness: 0.15, metalness: 0.5, side: THREE.DoubleSide }),
    );
    tube.rotation.z = Math.PI / 2;
    pipe.add(tube);
    for (const x of [-length / 2, length / 2]) {
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.44, 0.14, 32),
        new THREE.MeshStandardMaterial({ color: COLOURS.gold, metalness: 0.75, roughness: 0.3 }),
      );
      collar.rotation.z = Math.PI / 2;
      collar.position.x = x;
      pipe.add(collar);
    }
    const records = Array.from({ length: RECORDS_PER_PIPE }, () => {
      const record = create_block(0.24, 0.24, 0.24, COLOURS.gold, true);
      pipe.add(record);
      return record;
    });
    pipe.position.set((start_x + end_x) / 2, PIPE_HEIGHT, 0.4);
    root.add(pipe);
    return { pipe, records, length };
  }
  const pipe_in = create_pipe(-2.5, -1.55);
  const pipe_out = create_pipe(0.65, 1.4);

  const { dashboard, refresh } = create_hero_dashboard();
  const dashboard_holder = new THREE.Group();
  dashboard.scale.setScalar(DASHBOARD_SIZE);
  dashboard_holder.add(dashboard);
  dashboard_holder.position.set(DASHBOARD_X, 0, 0);
  root.add(dashboard_holder);

  function settle_position(object, [x, y, z], delta_s) {
    object.position.set(settle(object.position.x, x, delta_s), settle(object.position.y, y, delta_s), settle(object.position.z, z, delta_s));
  }

  run((delta_s, elapsed_s) => {
    const step = read_step();
    const is_loose = step === 0;

    sources.forEach(({ source, loose, tilt, stacked }, index) => {
      const float = Math.sin(elapsed_s * 1.3 + index * 2) * 0.12;
      settle_position(source, is_loose ? [loose[0], loose[1] + float, loose[2]] : stacked, delta_s);
      source.rotation.z = settle(source.rotation.z, is_loose ? tilt : 0, delta_s);
    });

    hidden_items.forEach(({ item, loose, found }) => {
      show_amount(item, step !== 1, delta_s);
      settle_position(item, is_loose ? loose : found, delta_s);
      item.userData.block.material.color.lerp(is_loose ? dim_colour : found_colour, Math.min(1, delta_s * 5));
    });

    show_amount(lake, step >= 1, delta_s);
    show_amount(lake_label, step === 1, delta_s);
    show_amount(hidden_label, step >= 2, delta_s);
    show_amount(dashboard_holder, step === 3, delta_s);
    show_amount(dashboard_label, step === 3, delta_s);
    refresh(delta_s, elapsed_s);

    for (const [{ pipe, records, length }, is_visible] of [[pipe_in, step >= 1], [pipe_out, step === 3]]) {
      show_amount(pipe, is_visible, delta_s);
      records.forEach((record, index) => {
        const share = (elapsed_s * RECORD_SPEED + index / RECORDS_PER_PIPE) % 1;
        record.position.x = (share - 0.5) * length;
      });
    }
  });
}
