import { LOAD_MARGIN } from "../constants.js";
import { build_bank_scene } from "../scenes/build_bank_scene.js";
import { build_cost_scene } from "../scenes/build_cost_scene.js";
import { build_gas_scene } from "../scenes/build_gas_scene.js";
import { build_hero_scene } from "../scenes/build_hero_scene.js";
import { build_kpi_scene } from "../scenes/build_kpi_scene.js";
import { build_metadata_scene } from "../scenes/build_metadata_scene.js";
import { build_retail_scene } from "../scenes/build_retail_scene.js";
import { build_security_scene } from "../scenes/build_security_scene.js";

/*
  Phones allow about eight 3d scenes on one page, and this uses all eight with the opening picture.
  To add a project scene: write a builder, add it here, and use the same name in data-scene in index.html.
*/
const project_builders = {
  kpi: build_kpi_scene,
  gas: build_gas_scene,
  metadata: build_metadata_scene,
  cost: build_cost_scene,
  security: build_security_scene,
  retail: build_retail_scene,
  bank: build_bank_scene,
};

/*
  Builds each 3d scene shortly before it scrolls into view.
  A scene that fails is logged and its flat drawing stays, so check the console if one looks flat.
*/
export function start_stages() {
  const builders = new Map();
  builders.set(document.querySelector(".hero_picture"), build_hero_scene);
  for (const project of document.querySelectorAll("[data-scene]")) {
    builders.set(project.querySelector(".drawing"), project_builders[project.dataset.scene]);
  }

  const load_observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const host = entry.target;
      load_observer.unobserve(host);
      try {
        builders.get(host)(host);
      } catch (error) {
        host.classList.remove("has_stage");
        console.error(`start_stages: could not build the 3d scene in '${host.parentElement.className}'`, error);
      }
    }
  }, { rootMargin: LOAD_MARGIN });
  for (const host of builders.keys()) load_observer.observe(host);
}
