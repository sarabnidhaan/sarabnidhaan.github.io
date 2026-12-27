import { LANE_COUNT, RECORDS_PER_LANE } from "../constants.js";

/*
  Returns the records of the opening picture. Each has a lane, a starting share of the crossing,
  and random offsets that make it look scattered until it is cleaned.
*/
export function create_records() {
  const records = [];
  for (let lane = 0; lane < LANE_COUNT; lane += 1) {
    for (let position = 0; position < RECORDS_PER_LANE; position += 1) {
      records.push({
        lane,
        start_share: position / RECORDS_PER_LANE,
        scattered_x: Math.random() - 0.5,
        scattered_y: Math.random(),
        scale: 0.5 + Math.random(),
        turn: Math.random() * Math.PI,
      });
    }
  }
  return records;
}
