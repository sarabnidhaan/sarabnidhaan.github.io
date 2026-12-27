import * as THREE from "three";
import { create_block } from "./create_block.js";
import { create_label } from "./create_label.js";

/* Returns a group holding a block with text on its front. The block is group.userData.block. */
export function create_labelled_block({ width, height, depth, colour, text, text_colour, text_size, is_metal = false }) {
  const group = new THREE.Group();
  const block = create_block(width, height, depth, colour, is_metal);
  const label = create_label(text, text_colour, text_size, true);
  label.position.z = depth / 2 + 0.02;
  group.add(block, label);
  group.userData.block = block;
  return group;
}
