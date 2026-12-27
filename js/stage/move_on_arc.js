/* Places an object along a hop between two points. share runs from 0 (start) to 1 (end). */
export function move_on_arc(object, start, end, share, hop_height) {
  object.position.lerpVectors(start, end, share);
  object.position.y += Math.sin(share * Math.PI) * hop_height;
}
