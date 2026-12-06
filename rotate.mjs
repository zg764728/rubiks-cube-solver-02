// Whole-cube rotations for the two-phase search.
//
// The search's phase-1 subgroup is <U, D, R2, F2, L2, B2>: which pair of opposite faces plays the U/D role
// decides the search tree. The 24 rotations of the cube fall into three groups of eight by that axis (U/D,
// R/L, F/B); rotations inside one group normalise the subgroup, so their searches are isomorphic and only
// one representative per axis is needed. This module builds all 24 rotations from 3D facelet coordinates
// (derived from cube.mjs's net), picks one representative per axis, and maps facelet strings and moves
// between the original frame and a rotated frame.
//
// A rotation moves stickers and centres together: the rotated facelet string is
// S'[j] = rho(S[perm[j]]), where perm[j] is the facelet that lands at j and rho relabels each letter by
// the movement of its centre. A move on face f in the rotated frame is the move on face faceMap[f] in
// the original frame (same power: rotations preserve clockwise-ness as seen from outside).

const FACES = 'URFDLB';

const NORM = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };

function pos(face, r, c) {
  switch (face) {
    case 'U': return [c - 1, 1, r - 1];
    case 'D': return [c - 1, -1, 1 - r];
    case 'F': return [c - 1, 1 - r, 1];
    case 'B': return [1 - c, 1 - r, -1];
    case 'R': return [1, 1 - r, 1 - c];
    case 'L': return [-1, 1 - r, c - 1];
  }
}

const key = (v) => v.join(',');
const lookup = new Map();
for (const f of FACES) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      lookup.set(key(NORM[f]) + '|' + key(pos(f, r, c)), 9 * FACES.indexOf(f) + 3 * r + c);
    }
  }
}

function* rotations() {
  const axes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const ex of axes) {
    for (const ey of axes) {
      for (const ez of axes) {
        // columns ex, ey, ez form a rotation iff ex x ey == ez (det +1, orthonormal)
        const cx = ey[1] * ez[2] - ey[2] * ez[1];
        const cy = ey[2] * ez[0] - ey[0] * ez[2];
        const cz = ey[0] * ez[1] - ey[1] * ez[0];
        if (cx !== ex[0] || cy !== ex[1] || cz !== ex[2]) continue;
        yield [ex, ey, ez];
      }
    }
  }
}

const applyMat = (R, v) => [
  R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2],
  R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2],
  R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2],
];
const transpose = (R) => [
  [R[0][0], R[1][0], R[2][0]],
  [R[0][1], R[1][1], R[2][1]],
  [R[0][2], R[1][2], R[2][2]],
];

function buildRot(R) {
  const Rt = transpose(R);
  const perm = new Array(54);
  const faceMap = {};
  const letterMap = {};
  for (const f of FACES) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const j = 9 * FACES.indexOf(f) + 3 * r + c;
        perm[j] = lookup.get(key(applyMat(Rt, NORM[f])) + '|' + key(applyMat(Rt, pos(f, r, c))));
      }
    }
    const sn = applyMat(Rt, NORM[f]);
    faceMap[f] = [...FACES].find((g) => key(NORM[g]) === key(sn));
    const rn = applyMat(R, NORM[f]);
    letterMap[f] = [...FACES].find((g) => key(NORM[g]) === key(rn));
  }
  return { perm, faceMap, letterMap };
}

/** One representative rotation per phase-1 axis, in fixed order: U/D, F/B, R/L. */
export const ORIENTATIONS = (() => {
  const reps = [];
  const seen = new Set();
  for (const R of rotations()) {
    const b = buildRot(R);
    const axisFace = b.faceMap.U;
    const axis = axisFace === 'U' || axisFace === 'D' ? 'UD' : axisFace === 'R' || axisFace === 'L' ? 'RL' : 'FB';
    if (seen.has(axis)) continue;
    seen.add(axis);
    reps.push(b);
  }
  return reps;
})();

/** The facelet string of the cube as seen in orientation `oi`. */
export function rotateFacelets(s, oi) {
  const { perm, letterMap } = ORIENTATIONS[oi];
  return Array.from({ length: 54 }, (_, j) => letterMap[s[perm[j]]]).join('');
}

/** A move number in orientation `oi`'s frame, as the move number in the original frame. */
export function unrotateMove(m, oi) {
  const f = FACES[(m / 3) | 0];
  return FACES.indexOf(ORIENTATIONS[oi].faceMap[f]) * 3 + (m % 3);
}
