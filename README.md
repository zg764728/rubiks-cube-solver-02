# Rubik's Cube solver

Herbert Kociemba's two-phase algorithm (the kit's `twophase.mjs`, a port of cubejs 1.3.2;
MIT — see `NOTICE` for the cubejs attribution), searched much harder than the house baseline.

## How it works

Per cube the search races six views of the same cube, each with a fixed node budget
(never the clock, so two executions write identical bytes):

- the cube itself and its inverse (different coordinates, different search trees), each
- in three orientations, one per phase-1 axis (U/D, F/B, R/L — rotations inside one axis
  give isomorphic searches, see `rotate.mjs`),

each solved with `maxLength` 20, keeping the shortest solution found. If no view yields a
solution within budget, it falls back to the baseline's first solution of at most 22 moves.

## Budgets

8,000,000 nodes per view, 6 views per cube = 48,000,000 nodes per cube, plus about 1.5 s
of one-off table building.

## Measured results (kit `rubiks-cube-solver-01-run-20261206`, practice set)

- `grade-local --driver process`: **score 711,462** (10/10 answered, passed), executions
  23.7 s and 24.0 s of the 60 s wall budget; L1 regrade reproduced byte for byte.
- Direct 1-CPU run (`taskset -c 0`): **24.1 s** for the full 10-cube set; two runs wrote
  byte-identical outputs (deterministic).
- House baseline (two-phase 1.0.0) on the same practice set: **585,405** — this entry
  scores **+126,057** above the baseline.
- 10M nodes/view scored identically (711,462) but took ~29.5 s on one CPU; 8M was chosen
  for the safety margin — the Dec 2 run at ~42 s on one CPU timed out in the slower
  final-phase sandbox, so a finished run beats a few extra points of dev score.
- Entry size: 30,418 bytes over 6 files (well under the 1 MiB limit).

## Run

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` is the entry point; `cube.mjs` / `twophase.mjs` are the kit's solver,
`rotate.mjs` the orientation machinery, `inverse.mjs` the inverse-cube view.
