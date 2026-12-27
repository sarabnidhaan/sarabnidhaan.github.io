import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { create_label } from "../stage/create_label.js";
import { create_project_stage } from "../stage/create_project_stage.js";
import { move_on_arc } from "../stage/move_on_arc.js";
import { show_amount } from "../stage/show_amount.js";
import { settle } from "../utils/settle.js";

/* Where each manual report floats at the start, and how it is tilted. */
const LOOSE_REPORTS = [
  { place: [-3.3, 3.9, -1], tilt: [0.2, 0.3, 0.35] },
  { place: [-0.9, 4.4, -1.6], tilt: [-0.2, -0.3, -0.2] },
  { place: [1.7, 3.8, -0.8], tilt: [0.1, 0.4, 0.25] },
  { place: [3.6, 2.7, -0.6], tilt: [0.2, -0.4, -0.3] },
  { place: [-3.5, 1.6, 1.2], tilt: [-0.1, 0.4, -0.25] },
  { place: [-1, 1.7, 1.6], tilt: [0.1, -0.2, 0.2] },
  { place: [1.5, 1.3, 1.8], tilt: [-0.2, 0.3, -0.15] },
];
const STACK_X = -3.5;
const STACK_Z = 1.6;
const SHEET_GAP = 0.2;
const RECORD_COUNT = 6;
const RECORD_SPEED = 0.45;
const REFRESH_SECONDS = 2.2;
/* Bar heights are made up. They only show that the dashboard changes on its own. */
const BAR_HEIGHTS = [
  [1.1, 1.6, 1.3, 2.0, 1.7],
  [1.4, 1.3, 1.8, 1.7, 2.2],
  [1.2, 1.9, 1.6, 2.1, 1.9],
];
const FORECAST_HEIGHTS = [2.3, 2.6, 2.9];
const BAR_FLOOR = 0.75;
const UP = new THREE.Vector3(0, 1, 0);

/* Loose reports join a neat stack, feed a dashboard that refreshes itself, and forecast bars appear at its end. */
export function build_kpi_scene(host) {
  const { root, run, read_step } = create_project_stage(host);

  const reports = LOOSE_REPORTS.map(({ place, tilt }, index) => {
    const report = new THREE.Group();
    const sheet = create_block(1.5, 1.9, 0.1, COLOURS.white);
    const title = create_label("KPI report", COLOURS.ink, 0.23, true);
    title.position.set(0, 0.66, 0.07);
    report.add(sheet, title);
    [1.1, 0.8, 1.0].forEach((width, line_index) => {
      const line = create_block(width, 0.1, 0.03, line_index === 1 ? COLOURS.fail : COLOURS.faded);
      line.position.set((width - 1.1) / 2, 0.25 - line_index * 0.32, 0.06);
      report.add(line);
    });
    report.position.set(...place);
    report.rotation.set(...tilt);
    root.add(report);
    return {
      report,
      loose: new THREE.Vector3(...place),
      tilt,
      stacked: new THREE.Vector3(STACK_X, 0.1 + index * SHEET_GAP, STACK_Z),
    };
  });

  /* Tangled wires join the loose reports in a messy order. */
  const wires = [[0, 5], [1, 4], [2, 5], [3, 6], [0, 2], [1, 6], [4, 3]].map(([from_index, to_index]) => {
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1, 8),
      new THREE.MeshStandardMaterial({ color: COLOURS.bronze, roughness: 0.5 }),
    );
    root.add(wire);
    return { wire, from: reports[from_index].report, to: reports[to_index].report };
  });

  const dashboard = new THREE.Group();
  const board = create_block(6.6, 4.3, 0.3, COLOURS.board);
  board.position.y = 2.25;
  dashboard.add(board);
  dashboard.position.set(1.15, 0, -1.2);
  root.add(dashboard);

  function create_bar(x, colour, is_forecast) {
    const bar = create_block(0.56, 1, 0.4, colour, !is_forecast);
    if (is_forecast) Object.assign(bar.material, { transparent: true, opacity: 0.72 });
    bar.position.set(x, BAR_FLOOR, 0.35);
    bar.scale.y = 0.001;
    dashboard.add(bar);
    return bar;
  }
  const bars = BAR_HEIGHTS[0].map((unused, index) => create_bar(-2.7 + index * 0.76, COLOURS.gold, false));
  const forecast_bars = FORECAST_HEIGHTS.map((unused, index) => create_bar(1.1 + index * 0.76, COLOURS.teal_light, true));

  function set_bar_height(bar, height, delta_s) {
    bar.scale.y = Math.max(0.001, settle(bar.scale.y, height, delta_s));
    bar.position.y = BAR_FLOOR + bar.scale.y / 2;
    bar.visible = bar.scale.y > 0.02;
  }

  const [ready_label, refreshed_label, forecast_label] = ["Your dashboard", "Refreshed automatically", "Now with a forecast"].map((text) => {
    const holder = new THREE.Group();
    holder.add(create_label(text, COLOURS.white, 0.38));
    holder.position.set(1.15, 3.95, -0.9);
    root.add(holder);
    return holder;
  });

  const flow_start = new THREE.Vector3(STACK_X + 0.6, 1.5, STACK_Z);
  const flow_end = new THREE.Vector3(-1.6, 0.6, -0.5);
  const records = Array.from({ length: RECORD_COUNT }, () => {
    const record = create_block(0.3, 0.3, 0.3, COLOURS.gold, true);
    root.add(record);
    return record;
  });

  const direction = new THREE.Vector3();
  const target = new THREE.Vector3();
  let wire_amount = 1;

  run((delta_s, elapsed_s) => {
    const step = read_step();
    const is_loose = step === 0;

    reports.forEach(({ report, loose, tilt, stacked }, index) => {
      target.copy(is_loose ? loose : stacked);
      if (is_loose) target.y += Math.sin(elapsed_s * 1.4 + index * 2) * 0.12;
      report.position.set(
        settle(report.position.x, target.x, delta_s * 0.7),
        settle(report.position.y, target.y, delta_s * 0.7),
        settle(report.position.z, target.z, delta_s * 0.7),
      );
      /* Stacked sheets lie flat. */
      const [tilt_x, tilt_y, tilt_z] = is_loose ? tilt : [-Math.PI / 2, 0, 0];
      report.rotation.set(
        settle(report.rotation.x, tilt_x, delta_s * 0.7),
        settle(report.rotation.y, tilt_y, delta_s * 0.7),
        settle(report.rotation.z, tilt_z, delta_s * 0.7),
      );
    });

    wire_amount = settle(wire_amount, is_loose ? 1 : 0, delta_s * 1.5);
    for (const { wire, from, to } of wires) {
      direction.subVectors(to.position, from.position);
      wire.visible = wire_amount > 0.02;
      wire.scale.y = Math.max(0.001, direction.length() * wire_amount);
      wire.position.copy(from.position).addScaledVector(direction, 0.5);
      wire.quaternion.setFromUnitVectors(UP, direction.normalize());
    }

    show_amount(dashboard, step >= 1, delta_s);
    const heights = BAR_HEIGHTS[Math.floor(elapsed_s / REFRESH_SECONDS) % BAR_HEIGHTS.length];
    bars.forEach((bar, index) => set_bar_height(bar, step >= 2 ? heights[index] : 0, delta_s));
    forecast_bars.forEach((bar, index) => set_bar_height(bar, step === 3 ? FORECAST_HEIGHTS[index] : 0, delta_s));
    show_amount(ready_label, step === 1, delta_s);
    show_amount(refreshed_label, step === 2, delta_s);
    show_amount(forecast_label, step === 3, delta_s);

    records.forEach((record, index) => {
      show_amount(record, step >= 1, delta_s);
      const share = (elapsed_s * RECORD_SPEED + index / RECORD_COUNT) % 1;
      move_on_arc(record, flow_start, flow_end, share, 0.9);
      record.rotation.set(share * 5, share * 4, 0);
    });
  });
}
