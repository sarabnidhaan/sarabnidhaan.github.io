import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MAX_PIXEL_RATIO, POINTER_TURN_RADIANS } from "../constants.js";
import { prefers_reduced_motion } from "../utils/prefers_reduced_motion.js";
import { settle } from "../utils/settle.js";

/*
  Creates a 3d canvas inside host with a camera, soft light and shadows.
  Inputs: host element, description for screen readers, camera position, the point it looks at, and
  shadow_reach, the half-size of the area that receives shadows.
  read_pose is optional and returns { turn, size } for the whole scene. It is read on every frame.
  Returns { root, camera, run }. Add objects to root, then call run(update).
  update(delta_s, elapsed_s) is called for each frame while the canvas is on screen.
  Throws if WebGL is not available. If the browser drops WebGL later, the flat drawing comes back.
*/
export function create_stage({ host, description, camera_position, look_at, field_of_view = 26, shadow_reach = 8, read_pose = () => ({ turn: 0, size: 1 }) }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.toneMapping = THREE.NeutralToneMapping;

  const canvas = renderer.domElement;
  canvas.className = "stage_canvas";
  /* three.js sets display directly on the canvas, which would stop scenes.css from hiding it. */
  canvas.style.display = "";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", description);
  host.append(canvas);

  const scene = new THREE.Scene();
  /* A soft studio room gives the metal something to reflect. */
  const reflections = new THREE.PMREMGenerator(renderer);
  scene.environment = reflections.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  reflections.dispose();
  const root = new THREE.Group();
  scene.add(root);

  const camera = new THREE.PerspectiveCamera(field_of_view, 1, 0.5, 400);
  camera.position.set(...camera_position);
  camera.lookAt(...look_at);

  scene.add(new THREE.HemisphereLight("#ffffff", "#5b7f88", 0.7));
  const sun = new THREE.DirectionalLight("#fff3df", 2.4);
  sun.position.set(-5, 11, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    left: -shadow_reach, right: shadow_reach, top: shadow_reach, bottom: -shadow_reach, near: 1, far: 40,
  });
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.42 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const wants_less_motion = prefers_reduced_motion();
  let pointer_share = 0;
  let previous_time = null;
  let elapsed_s = 0;
  let frame_id = null;
  let update_scene = null;

  if (!wants_less_motion) {
    window.addEventListener("pointermove", (event) => {
      pointer_share = event.clientX / window.innerWidth - 0.5;
    }, { passive: true });
  }

  function run_frame(time) {
    const delta_s = previous_time === null ? 0 : Math.min((time - previous_time) / 1000, 0.1);
    previous_time = time;
    /* With less motion, looping movement stands still and every step change lands at once. */
    if (!wants_less_motion) elapsed_s += delta_s;
    const { turn, size } = read_pose();
    root.rotation.y = settle(root.rotation.y, turn + pointer_share * POINTER_TURN_RADIANS, delta_s);
    root.scale.setScalar(settle(root.scale.x, size, delta_s));
    update_scene(wants_less_motion ? 100 : delta_s, elapsed_s);
    renderer.render(scene, camera);
    frame_id = requestAnimationFrame(run_frame);
  }

  function run(update) {
    update_scene = update;
    host.classList.add("has_stage");

    const size_observer = new ResizeObserver(() => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    });
    size_observer.observe(canvas);

    const screen_observer = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame_id);
      previous_time = null;
      if (entries.at(-1).isIntersecting) frame_id = requestAnimationFrame(run_frame);
    });
    screen_observer.observe(canvas);

    canvas.addEventListener("webglcontextlost", () => {
      console.error(`create_stage: the browser dropped the 3d scene '${description}', showing the flat drawing`);
      cancelAnimationFrame(frame_id);
      size_observer.disconnect();
      screen_observer.disconnect();
      host.classList.remove("has_stage");
    });
  }

  return { root, camera, run };
}
