import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  COLOURS, HERO_BAR_COUNT, HERO_CROSSING_MS, HERO_DEPTH_COUNT, HERO_RECORDS_PER_ROW, HERO_ROWS_PER_TABLE, HERO_SILVER_TABLE_COUNT,
} from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { create_stage } from "../stage/create_stage.js";
import { move_on_arc } from "../stage/move_on_arc.js";
import { prefers_reduced_motion } from "../utils/prefers_reduced_motion.js";
import { smooth_step } from "../utils/smooth_step.js";
import { create_data_sources } from "./create_data_sources.js";
import { create_hero_dashboard } from "./create_hero_dashboard.js";

const PLATE_HEIGHT = 0.4;
/* Silver tables float above each other. Each is a heading with its rows of records below it. */
const TABLE_GAP = 1.42;
const ROW_GAP = 0.4;
const HEADING_Y = 0.94;
const HEADING_HEIGHT = 0.42;
/* The bars stand on one shared base, so gold reads as a single chart. */
const BASE_HEIGHT = 0.25;
const FIRST_BAR_HEIGHT = 0.45;
const BAR_STEP = 0.68;
const STREAM_HEIGHT = 1.7;
/* Table edges and centres, as shares of half the picture width. Records join up between silver and gold. */
const SILVER_CENTRE_SHARE = -0.045;
const SILVER_WIDTH_SHARE = 0.23;
const GOLD_CENTRE_SHARE = 0.365;
const GOLD_WIDTH_SHARE = 0.27;
/* Plate width and the gap between plates, as shares of half the picture width. */
const PLATE_SHARE = 0.325;
const PLATE_GAP_SHARE = 0.02;
const ZONE_SHARE = PLATE_SHARE + PLATE_GAP_SHARE;
const START_SHARE = 0.25;
/* Heights of the database, the API and the files. */
const SOURCE_HEIGHTS = [1.25, 2.75, 4.15];
const FEED_COUNT = 5;
const FEED_SPEED = 0.4;

/*
  The opening picture in 3d, from end to end: records leave the data sources, tumble over a bronze plate,
  line up as several silver tables, join into one stream that builds a single gold chart, and feed a dashboard.
  The layout follows the width of the picture, so it also fits a phone.
*/
export function build_hero_scene(host) {
  const { root, camera, run } = create_stage({
    host,
    description: host.querySelector("#hero_canvas").getAttribute("aria-label"),
    camera_position: [0, 7.6, 17],
    look_at: [0, 1.75, 0],
    shadow_reach: 14,
  });
  const is_still = prefers_reduced_motion();

  const floors = [COLOURS.slate, COLOURS.bronze, COLOURS.silver, COLOURS.gold, COLOURS.board].map((colour) => {
    const floor = create_block(1, PLATE_HEIGHT, 5, colour, true);
    floor.position.y = PLATE_HEIGHT / 2;
    root.add(floor);
    return floor;
  });

  const sources = create_data_sources();
  root.add(...sources);
  const { dashboard, refresh } = create_hero_dashboard();
  dashboard.position.y = PLATE_HEIGHT;
  root.add(dashboard);
  const feed_start = new THREE.Vector3();
  const feed_end = new THREE.Vector3();
  const feed = Array.from({ length: FEED_COUNT }, () => {
    const block = create_block(1, 1, 1, COLOURS.gold, true);
    root.add(block);
    return block;
  });

  const headings = Array.from({ length: HERO_SILVER_TABLE_COUNT }, (unused, table) => {
    const heading = create_block(1, HEADING_HEIGHT, 0.6, COLOURS.silver, true);
    heading.position.y = PLATE_HEIGHT + table * TABLE_GAP + HEADING_Y;
    root.add(heading);
    return heading;
  });

  const chart_y = PLATE_HEIGHT + BASE_HEIGHT;
  const chart_base = create_block(1, BASE_HEIGHT, 1.7, COLOURS.gold, true);
  chart_base.position.y = PLATE_HEIGHT + BASE_HEIGHT / 2;
  root.add(chart_base);
  const bar_heights = Array.from({ length: HERO_BAR_COUNT }, (unused, index) => FIRST_BAR_HEIGHT + index * BAR_STEP);
  const bars = bar_heights.map((bar_height) => {
    const bar = create_block(1, bar_height, 1, COLOURS.gold, true);
    bar.position.y = chart_y + bar_height / 2;
    root.add(bar);
    return bar;
  });

  const records = [];
  const row_count = HERO_SILVER_TABLE_COUNT * HERO_ROWS_PER_TABLE;
  for (let row = 0; row < row_count; row += 1) {
    const table = Math.floor(row / HERO_ROWS_PER_TABLE);
    const row_in_table = row % HERO_ROWS_PER_TABLE;
    /* All rows close up into one stream, which passes over the shorter bars and lands on the first that is tall enough. */
    const stream_height = STREAM_HEIGHT + (row - (row_count - 1) / 2) * 0.2;
    const bar = bars[bar_heights.findIndex((bar_height) => bar_height > stream_height)];
    for (let depth = 0; depth < HERO_DEPTH_COUNT; depth += 1) {
      for (let position = 0; position < HERO_RECORDS_PER_ROW; position += 1) {
        records.push({
          silver_y: PLATE_HEIGHT + 0.22 + table * TABLE_GAP + row_in_table * ROW_GAP,
          gold_y: chart_y + stream_height,
          bar,
          depth,
          /* Tables take turns, so their records join the stream one after another. */
          start_share: (position + table / HERO_SILVER_TABLE_COUNT) / HERO_RECORDS_PER_ROW,
          scattered_x: Math.random() - 0.5,
          scattered_y: 0.3 + Math.random() * 3.6,
          scattered_z: (Math.random() - 0.5) * 4,
          scale: 0.6 + Math.random() * 0.9,
          turn: Math.random() * Math.PI * 2,
        });
      }
    }
  }
  const cubes = new THREE.InstancedMesh(
    new RoundedBoxGeometry(1, 1, 1, 2, 0.14),
    new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.6 }),
    records.length,
  );
  cubes.castShadow = true;
  cubes.receiveShadow = true;
  cubes.frustumCulled = false;
  root.add(cubes);

  const raw_colour = new THREE.Color(COLOURS.bronze);
  const clean_colour = new THREE.Color(COLOURS.silver);
  const ready_colour = new THREE.Color(COLOURS.gold);
  const cube = new THREE.Object3D();
  let half_width = 0;
  let layout_aspect = null;
  let moving_s = (START_SHARE * HERO_CROSSING_MS) / 1000;
  let previous_elapsed_s = 0;

  function update_layout() {
    layout_aspect = camera.aspect;
    const distance = camera.position.length();
    half_width = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distance * camera.aspect;
    floors.forEach((floor, index) => {
      floor.scale.x = half_width * PLATE_SHARE;
      floor.position.x = (index - 2) * half_width * ZONE_SHARE;
    });
    for (const heading of headings) {
      heading.position.x = half_width * SILVER_CENTRE_SHARE;
      heading.scale.x = half_width * SILVER_WIDTH_SHARE;
    }
    chart_base.position.x = half_width * GOLD_CENTRE_SHARE;
    chart_base.scale.x = half_width * GOLD_WIDTH_SHARE;
    const slot = (half_width * GOLD_WIDTH_SHARE * 0.94) / HERO_BAR_COUNT;
    bars.forEach((bar, index) => {
      bar.position.x = half_width * GOLD_CENTRE_SHARE + slot * (index - (HERO_BAR_COUNT - 1) / 2);
      bar.scale.x = slot * 0.78;
      bar.scale.z = Math.min(1.3, slot * 1.4);
    });

    const zone_width = half_width * PLATE_SHARE;
    sources.forEach((source) => {
      source.position.x = -2 * half_width * ZONE_SHARE;
      source.scale.setScalar(Math.min(1.25, zone_width * 0.8));
    });
    dashboard.position.x = 2 * half_width * ZONE_SHARE;
    dashboard.scale.set(Math.min(1.1, (zone_width * 0.92) / 4), Math.min(1.1, 0.5 + zone_width / 8), 1);
    feed_start.set(bars.at(-1).position.x, chart_y + bar_heights.at(-1), 0);
    feed_end.set(half_width * (2 * ZONE_SHARE - 0.06), 2.2, 0.4);
  }

  run((delta_s, elapsed_s) => {
    if (camera.aspect !== layout_aspect) update_layout();
    if (!is_still) moving_s += delta_s > 1 ? 0 : elapsed_s - previous_elapsed_s;
    previous_elapsed_s = elapsed_s;

    refresh(delta_s, moving_s);
    sources.forEach((source, index) => {
      source.position.y = SOURCE_HEIGHTS[index] + Math.sin(moving_s * 1.1 + index * 2) * 0.08;
      source.rotation.y = 0.25 + Math.sin(moving_s * 0.6 + index) * 0.15;
    });

    const cube_size = Math.min(0.36, half_width * 0.045);
    const silver_right = half_width * (SILVER_CENTRE_SHARE + SILVER_WIDTH_SHARE / 2);
    const gold_left = half_width * (GOLD_CENTRE_SHARE - GOLD_WIDTH_SHARE / 2);
    feed.forEach((block, index) => {
      const share = (moving_s * FEED_SPEED + index / FEED_COUNT) % 1;
      move_on_arc(block, feed_start, feed_end, share, 0.7);
      block.rotation.set(share * 4, share * 5, 0);
      block.scale.setScalar(cube_size * Math.max(0.001, smooth_step(0, 0.15, share) * (1 - smooth_step(0.85, 1, share))));
    });
    records.forEach((record, index) => {
      const share = ((moving_s * 1000) / HERO_CROSSING_MS + record.start_share) % 1;
      const order = smooth_step(0.3, 0.42, share);
      const disorder = 1 - order;
      const x = (share * 1.16 - 0.63) * half_width + record.scattered_x * half_width * 0.08 * disorder;
      const joined = smooth_step(silver_right, gold_left, x);
      const row_y = THREE.MathUtils.lerp(record.silver_y, record.gold_y, joined);
      const row_z = (record.depth - (HERO_DEPTH_COUNT - 1) / 2) * cube_size * 1.7;
      const drift = Math.sin(moving_s * 1.3 + record.turn) * 0.25;

      cube.position.set(
        x,
        (PLATE_HEIGHT + record.scattered_y + drift) * disorder + row_y * order,
        record.scattered_z * disorder + row_z * order,
      );
      const spin = (moving_s * 0.7 + record.turn) * disorder;
      cube.rotation.set(spin, spin * 0.7, 0);
      /* A record grows out of its source and shrinks into its bar when it arrives. */
      const arrival = smooth_step(0, 0.07, share) * (1 - smooth_step(record.bar.position.x - cube_size, record.bar.position.x, x));
      cube.scale.setScalar(Math.max(0.0001, cube_size * (record.scale * disorder + order) * arrival));
      cube.updateMatrix();
      cubes.setMatrixAt(index, cube.matrix);
      const plate_edge = (half_width * ZONE_SHARE) / 2;
      let record_colour = clean_colour;
      if (x < -plate_edge) record_colour = raw_colour;
      if (joined > 0.5) record_colour = ready_colour;
      cubes.setColorAt(index, record_colour);
    });
    cubes.instanceMatrix.needsUpdate = true;
    cubes.instanceColor.needsUpdate = true;
  });
}
