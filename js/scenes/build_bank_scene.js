import * as THREE from "three";
import { COLOURS } from "../constants.js";
import { create_label } from "../stage/create_label.js";
import { create_project_stage } from "../stage/create_project_stage.js";
import { show_amount } from "../stage/show_amount.js";
import { settle } from "../utils/settle.js";

/* Where each workflow floats in the tangle, and where it lands in migration order. */
const WORKFLOWS = [
  { name: "A", tangled: [-3.2, 3.9, -1], ordered: [-3.6, 0.72, -1.3] },
  { name: "B", tangled: [3.1, 4.2, -1.6], ordered: [-3.6, 0.72, 1.7] },
  { name: "C", tangled: [-3, 1.0, 1.2], ordered: [-1.2, 0.72, 1.7] },
  { name: "D", tangled: [3.3, 1.2, 0.8], ordered: [-1.2, 0.72, -1.3] },
  { name: "E", tangled: [0, 3.5, 0.6], ordered: [1.2, 0.72, 0.2], is_bottleneck: true },
  { name: "F", tangled: [0.3, 0.8, 2.6], ordered: [3.6, 0.72, 0.2] },
];
/* Pairs of positions in WORKFLOWS: the second workflow depends on the first. */
const DEPENDENCIES = [[0, 3], [1, 2], [0, 2], [3, 4], [2, 4], [4, 5]];
/* Slightly closer together than the columns, because labels nearer the viewer spread out. */
const ORDER_LABELS = [["First", -3.3], ["Second", -1.1], ["Third", 1.08], ["Last", 3.25]];
const UP = new THREE.Vector3(0, 1, 0);

/* Floating workflows are linked, the busiest one turns red, then all of them land in migration order. */
export function build_bank_scene(host) {
  const { root, run, read_step } = create_project_stage(host);

  const workflows = WORKFLOWS.map((workflow) => {
    const group = new THREE.Group();
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 48, 32),
      new THREE.MeshStandardMaterial({ color: COLOURS.white, roughness: 0.35 }),
    );
    ball.castShadow = true;
    const dark_label = create_label(workflow.name, COLOURS.ink, 0.6);
    const light_label = create_label(workflow.name, COLOURS.white, 0.6);
    group.add(ball, dark_label, light_label);
    group.position.set(...workflow.tangled);
    root.add(group);
    return {
      group, ball, dark_label, light_label,
      is_bottleneck: Boolean(workflow.is_bottleneck),
      tangled: new THREE.Vector3(...workflow.tangled),
      ordered: new THREE.Vector3(...workflow.ordered),
    };
  });

  const links = DEPENDENCIES.map(([from_index, to_index]) => {
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 1, 12),
      new THREE.MeshStandardMaterial({ color: COLOURS.silver, metalness: 0.6, roughness: 0.35 }),
    );
    tube.castShadow = true;
    root.add(tube);
    return { tube, from: workflows[from_index].group, to: workflows[to_index].group };
  });

  function create_held_label(text, size, position) {
    const holder = new THREE.Group();
    holder.add(create_label(text, COLOURS.white, size));
    holder.position.set(...position);
    root.add(holder);
    return holder;
  }
  const bottleneck_label = create_held_label("Bottleneck", 0.5, [0, 4.85, 0.6]);
  const order_labels = ORDER_LABELS.map(([text, x]) => create_held_label(text, 0.44, [x, 0.1, 3.3]));

  const colours = {
    waiting: new THREE.Color(COLOURS.white),
    blocked: new THREE.Color(COLOURS.fail),
    moved: new THREE.Color(COLOURS.teal_dark),
  };
  const direction = new THREE.Vector3();
  let link_amount = 0;

  run((delta_s, elapsed_s) => {
    const step = read_step();
    const is_ordered = step === 3;

    workflows.forEach((workflow, index) => {
      const is_blocked = step === 2 && workflow.is_bottleneck;
      const target = is_ordered ? workflow.ordered : workflow.tangled;
      const bob = is_ordered ? 0 : Math.sin(elapsed_s * 1.2 + index * 1.7) * 0.12;
      const { position } = workflow.group;
      position.set(
        settle(position.x, target.x, delta_s * 0.7),
        settle(position.y, target.y + bob, delta_s * 0.7),
        settle(position.z, target.z, delta_s * 0.7),
      );
      const size = is_blocked ? 1.25 + Math.sin(elapsed_s * 4) * 0.06 : 1;
      workflow.group.scale.setScalar(settle(workflow.group.scale.x, size, delta_s));

      let colour = colours.waiting;
      if (is_blocked) colour = colours.blocked;
      if (is_ordered) colour = colours.moved;
      workflow.ball.material.color.lerp(colour, Math.min(1, delta_s * 6));
      workflow.light_label.visible = is_blocked || is_ordered;
      workflow.dark_label.visible = !workflow.light_label.visible;
    });

    link_amount = settle(link_amount, step >= 1 ? 1 : 0, delta_s);
    for (const { tube, from, to } of links) {
      direction.subVectors(to.position, from.position);
      const length = direction.length() * link_amount;
      tube.visible = link_amount > 0.01;
      tube.scale.y = Math.max(length, 0.001);
      tube.position.copy(from.position).addScaledVector(direction, link_amount / 2);
      tube.quaternion.setFromUnitVectors(UP, direction.normalize());
    }

    show_amount(bottleneck_label, step === 2, delta_s);
    for (const label of order_labels) show_amount(label, is_ordered, delta_s);
  });
}
