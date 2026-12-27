import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { COLOURS, HERO_CROSSING_MS, HERO_DEPTH_COUNT, HERO_LANE_COUNT, HERO_RECORDS_PER_LANE } from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { create_stage } from "../stage/create_stage.js";
import { move_on_arc } from "../stage/move_on_arc.js";
import { prefers_reduced_motion } from "../utils/prefers_reduced_motion.js";
import { smooth_step } from "../utils/smooth_step.js";
import { create_data_sources } from "./create_data_sources.js";
import { create_hero_dashboard } from "./create_hero_dashboard.js";

const LANE_GAP = 0.72;
const PLATE_HEIGHT = 0.4;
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
  line up over silver, fly into the bars of a chart on gold, and feed a dashboard. The layout follows the width of the picture, so it also fits a phone.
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

  /* The lowest lane feeds the first and shortest bar, so records pass over the shorter bars. */
  const bars = [];
  for (let lane = 0; lane < HERO_LANE_COUNT; lane += 1) {
    const bar_height = 0.45 + lane * LANE_GAP;
    const bar = create_block(1, bar_height, 1, COLOURS.gold, true);
    bar.position.y = PLATE_HEIGHT + bar_height / 2;
    root.add(bar);
    bars.push(bar);
  }

  const records = [];
  for (let lane = 0; lane < HERO_LANE_COUNT; lane += 1) {
    for (let depth = 0; depth < HERO_DEPTH_COUNT; depth += 1) {
      for (let position = 0; position < HERO_RECORDS_PER_LANE; position += 1) {
        records.push({
          lane,
          depth,
          start_share: position / HERO_RECORDS_PER_LANE,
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
    const slot = (half_width * 0.3) / HERO_LANE_COUNT;
    bars.forEach((bar, lane) => {
      bar.position.x = half_width * 0.195 + slot * (lane + 0.5);
      bar.scale.x = slot * 0.74;
      bar.scale.z = Math.min(1.3, slot * 1.4);
    });

    const zone_width = half_width * PLATE_SHARE;
    sources.forEach((source) => {
      source.position.x = -2 * half_width * ZONE_SHARE;
      source.scale.setScalar(Math.min(1.25, zone_width * 0.8));
    });
    dashboard.position.x = 2 * half_width * ZONE_SHARE;
    dashboard.scale.set(Math.min(1.1, (zone_width * 0.92) / 4), Math.min(1.1, 0.5 + zone_width / 8), 1);
    feed_start.set(half_width * 0.48, PLATE_HEIGHT + HERO_LANE_COUNT * LANE_GAP, 0);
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
    feed.forEach((block, index) => {
      const share = (moving_s * FEED_SPEED + index / FEED_COUNT) % 1;
      move_on_arc(block, feed_start, feed_end, share, 0.7);
      block.rotation.set(share * 4, share * 5, 0);
      block.scale.setScalar(cube_size * Math.max(0.001, smooth_step(0, 0.15, share) * (1 - smooth_step(0.85, 1, share))));
    });
    records.forEach((record, index) => {
      const share = ((moving_s * 1000) / HERO_CROSSING_MS + record.start_share) % 1;
      const order = smooth_step(0.32, 0.48, share);
      const disorder = 1 - order;
      const bar_x = bars[record.lane].position.x;
      const x = (share * 1.16 - 0.63) * half_width + record.scattered_x * half_width * 0.08 * disorder;
      const lane_y = PLATE_HEIGHT + 0.25 + record.lane * LANE_GAP;
      const lane_z = (record.depth - (HERO_DEPTH_COUNT - 1) / 2) * cube_size * 1.7;
      const drift = Math.sin(moving_s * 1.3 + record.turn) * 0.25;

      cube.position.set(
        x,
        (PLATE_HEIGHT + record.scattered_y + drift) * disorder + lane_y * order,
        record.scattered_z * disorder + lane_z * order,
      );
      const spin = (moving_s * 0.7 + record.turn) * disorder;
      cube.rotation.set(spin, spin * 0.7, 0);
      /* A record grows out of its source and shrinks into its bar when it arrives. */
      const arrival = smooth_step(0, 0.07, share) * (1 - smooth_step(bar_x - cube_size, bar_x, x));
      cube.scale.setScalar(Math.max(0.0001, cube_size * (record.scale * disorder + order) * arrival));
      cube.updateMatrix();
      cubes.setMatrixAt(index, cube.matrix);
      const plate_edge = (half_width * ZONE_SHARE) / 2;
      let record_colour = clean_colour;
      if (x < -plate_edge) record_colour = raw_colour;
      if (x > plate_edge) record_colour = ready_colour;
      cubes.setColorAt(index, record_colour);
    });
    cubes.instanceMatrix.needsUpdate = true;
    cubes.instanceColor.needsUpdate = true;
  });
}
