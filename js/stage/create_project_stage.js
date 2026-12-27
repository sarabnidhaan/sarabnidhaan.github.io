import { SCROLL_START_SIZE, SCROLL_TURN_RADIANS } from "../constants.js";
import { create_stage } from "./create_stage.js";

/*
  Creates the stage used by every project scene, so they share one camera angle.
  While the project is pinned, scrolling turns the scene from an angle to square-on, so it is complete at the end.
  Returns { root, run, read_step }. read_step gives the step chosen by the player, starting at 0.
*/
export function create_project_stage(host) {
  const drawing = host.querySelector(".scene");
  const { root, run } = create_stage({
    host,
    description: drawing.getAttribute("aria-label"),
    camera_position: [0, 9.6, 18],
    look_at: [0, 1.55, 0.3],
    read_pose: () => {
      /* Without scroll control there is no progress value, and the scene stays square-on. */
      const progress = Number(drawing.dataset.progress ?? 1);
      return {
        turn: SCROLL_TURN_RADIANS * (1 - progress),
        size: SCROLL_START_SIZE + (1 - SCROLL_START_SIZE) * progress,
      };
    },
  });
  const read_step = () => Number(drawing.dataset.step);
  return { root, run, read_step };
}
