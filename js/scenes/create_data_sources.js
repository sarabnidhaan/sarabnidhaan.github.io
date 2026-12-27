import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_block } from "../stage/create_block.js";
import { create_label } from "../stage/create_label.js";

/*
  Returns the three raw data sources of the opening picture, bottom to top: a database, an API and files.
  Each is about one unit wide and one unit high, so the scene can size them to fit.
*/
export function create_data_sources() {
  const database = new THREE.Group();
  for (let layer = 0; layer < 3; layer += 1) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.27, 40),
      new THREE.MeshStandardMaterial({ color: COLOURS.teal_dark, roughness: 0.35, metalness: 0.3 }),
    );
    disc.position.y = (layer - 1) * 0.32;
    disc.castShadow = true;
    database.add(disc);
  }

  const api = new THREE.Group();
  const api_label = create_label("API", COLOURS.white, 0.34, true);
  api_label.position.z = 0.31;
  api.add(create_block(0.95, 0.72, 0.6, COLOURS.slate), api_label);

  const files = new THREE.Group();
  [-0.18, 0, 0.18].forEach((offset, index) => {
    const sheet = create_block(0.62, 0.8, 0.05, COLOURS.white);
    sheet.position.set(offset, -offset * 0.3, index * 0.12);
    files.add(sheet);
  });
  [0.2, 0.04, -0.12].forEach((line_y) => {
    const line = create_block(0.4, 0.07, 0.02, COLOURS.slate);
    line.position.set(0.18, line_y - 0.05, 0.28);
    files.add(line);
  });

  return [database, api, files];
}
