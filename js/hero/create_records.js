import { HERO_ROWS_PER_TABLE, HERO_SILVER_TABLE_COUNT, RECORDS_PER_ROW } from "../constants.js";

/*
  Returns the records of the opening picture. Each has a silver table, a row in it, a starting share of the crossing,
  and random offsets that make it look scattered until it is cleaned.
*/
export function create_records() {
  const records = [];
  for (let table = 0; table < HERO_SILVER_TABLE_COUNT; table += 1) {
    for (let row = 0; row < HERO_ROWS_PER_TABLE; row += 1) {
      for (let position = 0; position < RECORDS_PER_ROW; position += 1) {
        records.push({
          table,
          row,
          start_share: (position + table / HERO_SILVER_TABLE_COUNT) / RECORDS_PER_ROW,
          scattered_x: Math.random() - 0.5,
          scattered_y: Math.random(),
          scale: 0.5 + Math.random(),
          turn: Math.random() * Math.PI,
        });
      }
    }
  }
  return records;
}
