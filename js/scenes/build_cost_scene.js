import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { create_label } from "../stage/create_label.js";
import { create_labelled_block } from "../stage/create_labelled_block.js";
import { create_project_stage } from "../stage/create_project_stage.js";
import { move_on_arc } from "../stage/move_on_arc.js";
import { show_amount } from "../stage/show_amount.js";
import { settle } from "../utils/settle.js";

const CENTRE_X = -0.9;
const PIPELINE_SPACING = 1.75;
const JOB_SPACING = 2.2;
const RECORDS_PER_JOB = 3;
const RECORD_SPEED = 0.4;
/* The coin counts only show the direction of the change. They are not real figures. */
const COINS_BEFORE = 14;
const COINS_AFTER = 5;
const COIN_HEIGHT = 0.24;
const TEAM_BARS = [["Team A", 1.9], ["Team B", 1.3], ["Team C", 0.8]];

/* Four pipelines merge into one dynamic pipeline, which starts Databricks jobs, the cost stack shrinks, and a dashboard shows each team its cost. */
export function build_cost_scene(host) {
  const { root, run, read_step } = create_project_stage(host);

  const pipelines = [1, 2, 3, 4].map((number) => {
    const pipeline = create_labelled_block({
      width: 1.55, height: 1.1, depth: 1.1, colour: COLOURS.silver, text: `Pipe ${number}`, text_colour: COLOURS.ink, text_size: 0.38, is_metal: true,
    });
    root.add(pipeline);
    return { pipeline, home_x: CENTRE_X + (number - 2.5) * PIPELINE_SPACING };
  });

  const dynamic_pipeline = create_labelled_block({
    width: 5.2, height: 1.2, depth: 1.3, colour: COLOURS.gold, text: "Dynamic pipeline", text_colour: COLOURS.ink, text_size: 0.48, is_metal: true,
  });
  dynamic_pipeline.position.set(CENTRE_X, 2.2, -1.4);
  root.add(dynamic_pipeline);

  const jobs = [1, 2, 3].map((number) => {
    const x = CENTRE_X + (number - 2) * JOB_SPACING;
    const job = create_labelled_block({
      width: 1.8, height: 1, depth: 1.1, colour: COLOURS.bronze, text: `Job ${number}`, text_colour: COLOURS.ink, text_size: 0.42, is_metal: true,
    });
    job.position.set(x, 0.5, 2.2);
    root.add(job);
    const records = Array.from({ length: RECORDS_PER_JOB }, () => {
      const record = create_block(0.28, 0.28, 0.28, COLOURS.white);
      root.add(record);
      return record;
    });
    return { job, records, start: new THREE.Vector3(x, 1.7, -0.6), end: new THREE.Vector3(x, 1.15, 2.2) };
  });

  const coins = Array.from({ length: COINS_BEFORE }, (unused, index) => {
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, COIN_HEIGHT * 0.82, 40),
      new THREE.MeshStandardMaterial({ color: COLOURS.gold, metalness: 0.75, roughness: 0.28 }),
    );
    coin.castShadow = true;
    coin.receiveShadow = true;
    coin.position.set(3.8, COIN_HEIGHT * (index + 0.5), 0.6);
    root.add(coin);
    return coin;
  });
  const cost_label = create_label("Cost", COLOURS.white, 0.5);
  cost_label.position.set(3.8, 4, 0.6);
  root.add(cost_label);

  const dashboard = new THREE.Group();
  const board = create_block(6, 4.1, 0.3, COLOURS.board);
  board.position.y = 2.05;
  const board_title = create_label("Azure cost by team", COLOURS.white, 0.42, true);
  board_title.position.set(0, 3.55, 0.2);
  dashboard.add(board, board_title);
  TEAM_BARS.forEach(([team, height], index) => {
    const x = (index - 1) * 1.8;
    const bar = create_block(0.95, height, 0.4, COLOURS.gold, true);
    bar.position.set(x, 0.85 + height / 2, 0.35);
    const team_label = create_label(team, COLOURS.white, 0.32, true);
    team_label.position.set(x, 0.48, 0.2);
    dashboard.add(bar, team_label);
  });
  dashboard.position.set(CENTRE_X, 0, 0);
  root.add(dashboard);

  run((delta_s, elapsed_s) => {
    const step = read_step();
    const is_merged = step >= 1;
    const is_running = step === 1 || step === 2;

    for (const { pipeline, home_x } of pipelines) {
      show_amount(pipeline, !is_merged, delta_s);
      pipeline.position.set(settle(pipeline.position.x, is_merged ? CENTRE_X : home_x, delta_s), 2.2, -1.4);
    }
    show_amount(dynamic_pipeline, is_running, delta_s);
    show_amount(dashboard, step === 3, delta_s);

    jobs.forEach(({ job, records, start, end }, job_index) => {
      show_amount(job, is_running, delta_s);
      records.forEach((record, record_index) => {
        show_amount(record, is_running, delta_s);
        const share = (elapsed_s * RECORD_SPEED + record_index / RECORDS_PER_JOB + job_index * 0.13) % 1;
        move_on_arc(record, start, end, share, 0.5);
      });
    });

    const coin_count = step >= 2 ? COINS_AFTER : COINS_BEFORE;
    coins.forEach((coin, index) => show_amount(coin, index < coin_count, delta_s));
    cost_label.position.y = settle(cost_label.position.y, coin_count * COIN_HEIGHT + 0.65, delta_s);
  });
}
