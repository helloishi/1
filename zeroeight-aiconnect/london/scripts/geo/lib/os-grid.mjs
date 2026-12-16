// British National Grid: the two-letter names of 100 km squares ("TQ", "TL").
// OS tiled products are published per square, so we need the names of the
// squares a bounding box touches.
//
// Letter arithmetic after Chris Veness, "OS National Grid references"
// (movable-type.co.uk, MIT licence). The letter "I" is never used.

const SQUARE = 100_000; // metres

/**
 * Names of all 100 km squares that intersect a box in BNG metres.
 *
 * @param {[number, number, number, number]} bbox  [minE, minN, maxE, maxN]
 * @returns {string[]} e.g. ["SU", "TQ", "SP", "TL"]
 */
export function gridSquaresForBbox([minE, minN, maxE, maxN]) {
  const names = [];
  for (let n = Math.floor(minN / SQUARE); n <= Math.floor(maxN / SQUARE); n++) {
    for (let e = Math.floor(minE / SQUARE); e <= Math.floor(maxE / SQUARE); e++) {
      names.push(gridSquareName(e, n));
    }
  }
  return names;
}

/**
 * The box of a named 100 km square in BNG metres, found by naming every square of the grid
 * (7 × 13 squares cover Great Britain).
 *
 * @param {string} name  e.g. "TQ"
 * @returns {[number, number, number, number]} [minE, minN, maxE, maxN]
 */
export function gridSquareBounds(name) {
  for (let n = 0; n < 13; n++) {
    for (let e = 0; e < 7; e++) {
      if (gridSquareName(e, n) === name) {
        return [e * SQUARE, n * SQUARE, (e + 1) * SQUARE, (n + 1) * SQUARE];
      }
    }
  }
  throw new Error(`Not a British National Grid square: ${name}`);
}

/** Name of the square with index (e, n) counted in 100 km from the grid origin. */
function gridSquareName(e, n) {
  let first = (19 - n) - ((19 - n) % 5) + Math.floor((e + 10) / 5);
  let second = (((19 - n) * 5) % 25) + (e % 5);
  if (first > 7) first++; // skip "I"
  if (second > 7) second++;
  return String.fromCharCode(65 + first) + String.fromCharCode(65 + second);
}
