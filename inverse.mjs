// The inverse cube, a second genuinely different view for the two-phase search.
//
// The inverse of a cube has different twist/flip/slice coordinates, so the search explores a different
// tree. If a move sequence M' solves the inverse cube (C^-1 . M' = solved), then the inverse sequence
// solves the original cube (C . M'^-1 = solved).

import { Cube } from './cube.mjs';

/** The facelet string of the inverse of `cube` (cubie form: invert the permutation, negate orientations). */
export function inverseFacelets(cube) {
  const c = new Cube();
  for (let i = 0; i < 8; i++) {
    const j = cube.cp.indexOf(i);
    c.cp[i] = j;
    c.co[i] = (3 - cube.co[j]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    const j = cube.ep.indexOf(i);
    c.ep[i] = j;
    c.eo[i] = (2 - cube.eo[j]) % 2;
  }
  return c.toFacelets();
}

/** The inverse of a move sequence: reversed order, each move inverted (quarter <-> counter-quarter). */
export function inverseMoves(moves) {
  return moves.slice().reverse().map((m) => ((m / 3) | 0) * 3 + (m % 3 === 0 ? 2 : m % 3 === 2 ? 0 : 1));
}
