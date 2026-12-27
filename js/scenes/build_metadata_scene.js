import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { create_label } from "../stage/create_label.js";
import { create_labelled_block } from "../stage/create_labelled_block.js";
import { create_project_stage } from "../stage/create_project_stage.js";
import { move_on_arc } from "../stage/move_on_arc.js";
import { show_amount } from "../stage/show_amount.js";
import { settle } from "../utils/settle.js";

const RECORD_COUNT = 9;
const RECORD_SPEED = 0.16;

/* One metadata row builds a pipeline of tanks, records hop through it, and a change keeps the old version. */
export function build_metadata_scene(host) {
  const { root, run, read_step } = create_project_stage(host);

  function create_row(text, colour, text_colour, y) {
    const row = create_labelled_block({ width: 6.8, height: 0.66, depth: 0.4, colour, text, text_colour, text_size: 0.38 });
    row.position.set(0, y, -2.2);
    root.add(row);
    return row;
  }
  create_row("customers, from a database, daily", COLOURS.white, COLOURS.ink, 4.3);
  create_row("orders, from an api, hourly", COLOURS.white, COLOURS.ink, 3.55);
  const new_row = create_row("meters, from a flat file, daily", COLOURS.gold, COLOURS.ink, 2.8);
  let new_row_offset = 0;
  let previous_step = null;

  const stations = [
    { text: "Data Factory", colour: COLOURS.white, text_colour: COLOURS.ink, x: -3.3, is_tank: false },
    { text: "Bronze", colour: COLOURS.bronze, text_colour: COLOURS.ink, x: -0.85, is_tank: true },
    { text: "Silver", colour: COLOURS.silver, text_colour: COLOURS.ink, x: 1.25, is_tank: true },
    { text: "Gold", colour: COLOURS.gold, text_colour: COLOURS.ink, x: 3.35, is_tank: true },
  ].map((station) => {
    const group = new THREE.Group();
    let body;
    if (station.is_tank) {
      body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 0.88, 1.2, 48),
        new THREE.MeshStandardMaterial({ color: station.colour, roughness: 0.28, metalness: 0.75 }),
      );
      body.castShadow = true;
      body.receiveShadow = true;
    } else {
      body = create_block(2.5, 1.2, 1.5, station.colour);
    }
    body.position.y = 0.6;
    const label = create_label(station.text, station.text_colour, 0.4);
    label.position.set(0, 0.42, 0);
    group.add(body, label);
    group.position.set(station.x, 0, 0.7);
    root.add(group);
    return { group, top: new THREE.Vector3(station.x, 1.35, 0.7) };
  });

  const records = Array.from({ length: RECORD_COUNT }, () => {
    const record = create_block(0.3, 0.3, 0.3, COLOURS.white);
    root.add(record);
    return record;
  });

  function create_version(text, colour, text_colour) {
    const card = create_labelled_block({ width: 3.5, height: 0.62, depth: 0.7, colour, text, text_colour, text_size: 0.36 });
    card.position.set(0, 0.32, 3.5);
    root.add(card);
    return card;
  }
  const first_version = create_version("Basic plan, current", COLOURS.white, COLOURS.ink);
  const closed_version = create_version("Basic plan, closed", COLOURS.faded, COLOURS.ink);
  const new_version = create_version("Plus plan, current", COLOURS.gold, COLOURS.ink);

  run((delta_s, elapsed_s) => {
    const step = read_step();
    if (step === 0 && previous_step !== 0) new_row_offset = 5;
    previous_step = step;
    new_row_offset = settle(new_row_offset, 0, delta_s);
    new_row.position.x = new_row_offset;

    /* Each station starts growing once the one before it is mostly there. */
    stations.forEach(({ group }, index) => {
      const is_previous_ready = index === 0 || stations[index - 1].group.userData.amount > 0.6;
      show_amount(group, step >= 1 && (is_previous_ready || delta_s > 1), delta_s);
    });

    records.forEach((record, index) => {
      show_amount(record, step >= 2, delta_s);
      const journey = ((elapsed_s * RECORD_SPEED + index / RECORD_COUNT) % 1) * (stations.length - 1);
      const from_index = Math.floor(journey);
      move_on_arc(record, stations[from_index].top, stations[from_index + 1].top, journey - from_index, 0.8);
      record.rotation.set(0, journey * 3, journey * 2);
    });

    const has_changed = step === 3;
    show_amount(first_version, step === 2, delta_s);
    show_amount(closed_version, has_changed, delta_s);
    show_amount(new_version, has_changed, delta_s);
    closed_version.position.x = settle(closed_version.position.x, has_changed ? -1.95 : 0, delta_s);
    new_version.position.x = settle(new_version.position.x, has_changed ? 1.95 : 4, delta_s);
  });
}
