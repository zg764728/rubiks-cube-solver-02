// Rubik's Cube solver: Herbert Kociemba's two-phase algorithm (kit's twophase.mjs, a cubejs 1.3.2 port;
// MIT, see NOTICE), searched much harder than the house baseline.
//
// Per cube the search races six views of the same cube, each with a fixed node budget (never the clock,
// so two executions write identical bytes):
//   - the cube itself and its inverse (different coordinates, different search trees), each
//   - in three orientations, one per phase-1 axis (U/D, F/B, R/L; rotations inside one axis give
//     isomorphic searches, see rotate.mjs),
// each solved with maxLength 20, keeping the shortest solution found. If no view yields a solution
// within budget, it falls back to the baseline's first solution of at most 22 moves.
//
// Budgets (nodes, counted by the search): 8,000,000 per view, 6 views per cube = 48,000,000 nodes per
// cube, plus about 1.5 s of one-off table building. On the practice set this runs in ~24 s on one CPU.
// (10M/view scored identically on this practice set but took ~30 s; 8M was chosen for the safety
// margin, since the Dec 2 run at ~42 s timed out in the slower final-phase sandbox.)

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ORIENTATIONS, rotateFacelets, unrotateMove } from './rotate.mjs';
import { inverseFacelets, inverseMoves } from './inverse.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Node budget per view (one orientation of the cube or its inverse). */
const RACE_NODES = 8000000;
/** Longest solution the race accepts. */
const MAX_LENGTH = 20;

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const invFacelets = inverseFacelets(cube);
  let best = null;
  for (let side = 0; side < 2; side++) {
    const base = side === 0 ? facelets : invFacelets;
    for (let oi = 0; oi < ORIENTATIONS.length; oi++) {
      const view = Cube.fromFacelets(rotateFacelets(base, oi));
      const { moves } = solve(view, { maxLength: MAX_LENGTH, nodes: RACE_NODES });
      if (!moves) continue;
      let cand = moves.map((m) => unrotateMove(m, oi));
      if (side === 1) cand = inverseMoves(cand);
      if (best === null || cand.length < best.length) best = cand;
    }
  }
  if (best === null) {
    const { moves } = solve(cube, { maxLength: 22, first: true });
    best = moves ?? [];
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
