import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { create_label } from "../stage/create_label.js";
import { create_project_stage } from "../stage/create_project_stage.js";
import { move_on_arc } from "../stage/move_on_arc.js";
import { show_amount } from "../stage/show_amount.js";
import { settle } from "../utils/settle.js";
import { create_role_dashboard } from "./create_role_dashboard.js";

const ROW_DEPTHS = [-2.4, 0.2, 2.8];
const RECORDS_PER_ROW = 4;
const RECORD_SPEED = 0.35;
const RING_HEIGHT = 1.05;
/* Row-level security: a manager sees one department, a director sees them all. Heights are made up. */
const MANAGER_BARS = [{ height: 1.3 }, { height: 1.6 }, { height: 2, is_forecast: true }];
const DIRECTOR_BARS = [
  { height: 1.6 }, { height: 2, is_forecast: true },
  { height: 1.1 }, { height: 1.4, is_forecast: true },
  { height: 1.9 }, { height: 2.2, is_forecast: true },
];

/* Three QlikView scripts send their logic across to three notebooks, then every row gets a validation ring.
   Last, the finished dashboards show each role its own numbers. */
export function build_retail_scene(host) {
  const { root, run, read_step } = create_project_stage(host);
  const migration = new THREE.Group();
  const manager_view = create_role_dashboard("Department manager", 3.6, MANAGER_BARS);
  manager_view.position.set(-2.45, 0, 0.6);
  const director_view = create_role_dashboard("Regional director", 4.5, DIRECTOR_BARS);
  director_view.position.set(2.05, 0, 0.6);
  root.add(migration, manager_view, director_view);

  [["QlikView", -2.9], ["Databricks", 2.9]].forEach(([text, x]) => {
    const heading = create_label(text, COLOURS.white, 0.55);
    heading.position.set(x, 3, -2.9);
    migration.add(heading);
  });

  const rows = ROW_DEPTHS.map((z, index) => {
    const script = create_block(2.5, 1.3, 1.3, COLOURS.silver, true);
    script.position.set(-2.9, 0.65, z);
    const script_label = create_label(`Script ${index + 1}`, COLOURS.ink, 0.42, true);
    script_label.position.set(-2.9, 0.65, z + 0.67);

    /* The notebook opens by turning up around its bottom edge. */
    const notebook = new THREE.Group();
    const page = create_block(2.7, 1.7, 0.2, COLOURS.gold);
    page.position.y = 0.85;
    const notebook_label = create_label(`Layer ${index + 1}`, COLOURS.ink, 0.42, true);
    notebook_label.position.set(0, 1.32, 0.13);
    notebook.add(page, notebook_label);
    [1.9, 1.3].forEach((width, line_index) => {
      const code_line = create_block(width, 0.13, 0.06, COLOURS.ink);
      code_line.position.set((width - 2.1) / 2, 0.82 - line_index * 0.3, 0.12);
      notebook.add(code_line);
    });
    notebook.position.set(2.9, 0, z);

    const ring = new THREE.Group();
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.11, 20, 48),
      new THREE.MeshStandardMaterial({ color: COLOURS.white, roughness: 0.35 }),
    );
    hoop.rotation.y = 0.45;
    hoop.castShadow = true;
    const check = create_label("✓", COLOURS.white, 0.6);
    ring.add(hoop, check);
    ring.position.set(0, RING_HEIGHT, z);

    const records = Array.from({ length: RECORDS_PER_ROW }, () => {
      const record = create_block(0.3, 0.3, 0.3, COLOURS.gold);
      migration.add(record);
      return record;
    });
    migration.add(script, script_label, notebook, ring);
    return {
      script, script_label, notebook, ring, records,
      start: new THREE.Vector3(-1.6, 0.7, z),
      end: new THREE.Vector3(1.6, 0.7, z),
    };
  });

  run((delta_s, elapsed_s) => {
    const step = read_step();
    show_amount(migration, step < 3, delta_s);
    show_amount(manager_view, step === 3, delta_s);
    show_amount(director_view, step === 3, delta_s);
    rows.forEach((row, row_index) => {
      /* The old scripts sink as their logic moves over. */
      const script_height = settle(row.script.scale.y, step >= 1 ? 0.5 : 1, delta_s);
      row.script.scale.y = script_height;
      row.script.position.y = 0.65 * script_height;
      row.script_label.position.y = 0.65 * script_height;

      show_amount(row.notebook, step >= 1, delta_s);
      row.notebook.rotation.x = -1.4 * (1 - row.notebook.userData.amount);
      show_amount(row.ring, step >= 2, delta_s);

      row.records.forEach((record, record_index) => {
        show_amount(record, step >= 1, delta_s);
        const share = (elapsed_s * RECORD_SPEED + record_index / RECORDS_PER_ROW + row_index * 0.11) % 1;
        move_on_arc(record, row.start, row.end, share, RING_HEIGHT - 0.7);
        record.rotation.set(share * 4, share * 4, 0);
      });
    });
  });
}
