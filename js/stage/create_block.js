import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/* Returns a box with softened edges that casts and receives shadows. is_metal gives it a polished look. */
export function create_block(width, height, depth, colour, is_metal = false) {
  const corner = Math.min(width, height, depth) * 0.18;
  const block = new THREE.Mesh(
    new RoundedBoxGeometry(width, height, depth, 3, corner),
    new THREE.MeshStandardMaterial({ color: colour, roughness: is_metal ? 0.3 : 0.45, metalness: is_metal ? 0.75 : 0 }),
  );
  block.castShadow = true;
  block.receiveShadow = true;
  return block;
}
