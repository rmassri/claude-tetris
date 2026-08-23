# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Vanilla Tetris implementation: HTML5 Canvas + CSS + JavaScript (ES6+). No dependencies, no build tools, no package manager — `game.js` is loaded directly as a `<script>` tag.

## Running the game

There is no build/lint/test tooling. Open `index.html` directly, or serve it statically:

```bash
open index.html              # macOS, quickest for manual testing
python3 -m http.server 8000  # or: npx serve .
```

There are no automated tests. Verify changes by opening the game in a browser and playing through the affected mechanic (movement, rotation, line clears, level-up, game over, pause/restart).

## Architecture

Three files, all logic lives in `game.js` (~300 lines, single global scope, no modules):

- **`index.html`** — DOM shell: main `#board` canvas (300×600, i.e. `COLS×BLOCK` × `ROWS×BLOCK`), a `#next-canvas` preview canvas, HUD spans (`#score`, `#lines`, `#level`), and a shared `#overlay` div reused for both PAUSE and GAME OVER states.
- **`style.css`** — dark/retro arcade visual theme only.
- **`game.js`** — all state and logic, structured around a `requestAnimationFrame` loop:
  - **Board model**: `board` is a `ROWS × COLS` matrix; each cell is `0` (empty) or a piece color index `1–7`.
  - **Pieces**: `PIECES` are square matrices (indices 1–7 map to `COLORS`). Rotation (`rotateCW`) is a transpose + row reversal, not per-piece rotation tables.
  - **Collision** (`collide`): bounds + board-occupancy check against a shape at a given offset.
  - **Wall kicks** (`tryRotate`): after rotating, tries offsets `[0, -1, 1, -2, 2]` columns until one doesn't collide.
  - **Game loop** (`loop`): accumulates elapsed time each frame; drops the piece one row once `dropAccum >= dropInterval`, otherwise locks it (`lockPiece` → `merge` + `clearLines` + `spawn`).
  - **Line clearing / scoring**: `clearLines` removes full rows bottom-up; `LINE_SCORES = [0,100,300,500,800]` scaled by `level`. Level increases every 10 lines; `dropInterval = max(100, 1000 - (level-1)*90)`.
  - **Ghost piece**: `ghostY` projects the current piece straight down to its landing row; drawn at `globalAlpha = 0.2`.
  - All rendering happens in `draw()` (main board) and `drawNext()` (preview), both built on the shared `drawBlock` helper.
  - Input is a single `keydown` listener switching on `e.code` (arrows, `KeyX` rotate, `Space` hard drop, `KeyP` pause). `restartBtn` click re-runs `init()`.

## Tunable constants (top of `game.js`)

`COLS`, `ROWS`, `BLOCK`, `COLORS`, `LINE_SCORES`, `dropInterval`. If `COLS`/`ROWS`/`BLOCK` change, update the `#board` canvas `width`/`height` in `index.html` to match (`COLS×BLOCK`, `ROWS×BLOCK`).
