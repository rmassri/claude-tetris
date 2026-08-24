'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#7986cb', // J - indigo
  '#ffb74d', // L - orange
  '#b0bec5', // N - tuerca (gris metálico)
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[8,8,8],[8,0,8],[8,8,8]],                  // N - tuerca (agujero en el centro)
];

const PIECE_COUNT = PIECES.length - 1;

const LINE_SCORES = [0, 100, 300, 500, 800];

const HS_KEY = 'tetris_highscores_v1';
const STATS_KEY = 'tetris_stats_v1';
const MAX_SCORES = 5;

const SKINS = {
  retro: {
    label: 'Retro',
    bg: '#1a1a25',
    grid: '#22222e',
    colors: COLORS,
    render: 'retro',
  },
  neon: {
    label: 'Neon',
    bg: '#000000',
    grid: '#0a2233',
    colors: [null, '#00e5ff', '#fff700', '#e040fb', '#00ff7f', '#ff1744', '#536dfe', '#ff9100', '#80d8ff'],
    render: 'neon',
  },
  pastel: {
    label: 'Pastel',
    bg: '#2a2a35',
    grid: '#33333f',
    colors: [null, '#a8e6f0', '#fff2b2', '#e0b8ec', '#bfe6c0', '#f4b8b8', '#b8c2f0', '#ffd7a8', '#d8dee3'],
    render: 'pastel',
  },
  pixel: {
    label: 'Pixel art',
    bg: '#1a1a25',
    grid: '#22222e',
    colors: COLORS,
    render: 'pixel',
  },
};

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const skinSelect = document.getElementById('skin-select');

const startOverlay = document.getElementById('start-overlay');
const startBtn = document.getElementById('start-btn');
const startScoresTable = document.getElementById('start-scores-table');
const startBestCombo = document.getElementById('start-best-combo');
const startMaxLines = document.getElementById('start-max-lines');
const resetRecordsBtnStart = document.getElementById('reset-records-btn-start');

const overlayExtra = document.getElementById('overlay-extra');
const overlayNewRecord = document.getElementById('overlay-newrecord');
const playerNameInput = document.getElementById('player-name');
const saveScoreBtn = document.getElementById('save-score-btn');
const overlayScoresTable = document.getElementById('overlay-scores-table');
const overlayBestCombo = document.getElementById('overlay-best-combo');
const overlayMaxLines = document.getElementById('overlay-max-lines');
const resetRecordsBtn = document.getElementById('reset-records-btn');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let combo, maxComboThisGame, pendingScoreSave;

function loadHighScores() {
  try {
    const list = JSON.parse(localStorage.getItem(HS_KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveHighScores(list) {
  localStorage.setItem(HS_KEY, JSON.stringify(list));
}

function loadStats() {
  try {
    const stats = JSON.parse(localStorage.getItem(STATS_KEY)) || {};
    return { bestCombo: stats.bestCombo || 0, maxLines: stats.maxLines || 0 };
  } catch {
    return { bestCombo: 0, maxLines: 0 };
  }
}

function saveStats(stats) {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

function qualifiesForTop(scoreValue) {
  if (scoreValue <= 0) return false;
  const list = loadHighScores();
  if (list.length < MAX_SCORES) return true;
  return scoreValue > list[list.length - 1].score;
}

function addHighScore(name, scoreValue) {
  const list = loadHighScores();
  const entry = { name: name || 'AAA', score: scoreValue };
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  const trimmed = list.slice(0, MAX_SCORES);
  saveHighScores(trimmed);
  return { list: trimmed, entry };
}

function renderScoresTable(tableEl, list, highlightIndex) {
  const body = tableEl.tBodies[0];
  body.innerHTML = '';
  if (!list.length) {
    const row = document.createElement('tr');
    row.innerHTML = '<td colspan="3" class="empty-row">Sin récords todavía</td>';
    body.appendChild(row);
    return;
  }
  list.forEach((entry, i) => {
    const row = document.createElement('tr');
    if (i === highlightIndex) row.classList.add('highlight');
    const name = document.createElement('td');
    name.textContent = entry.name;
    row.innerHTML = `<td>${i + 1}</td>`;
    row.appendChild(name);
    const points = document.createElement('td');
    points.textContent = entry.score.toLocaleString();
    row.appendChild(points);
    body.appendChild(row);
  });
}

function renderStats(comboEl, linesEl2) {
  const stats = loadStats();
  comboEl.textContent = stats.bestCombo;
  linesEl2.textContent = stats.maxLines;
}

function refreshAllRecordViews() {
  const list = loadHighScores();
  renderScoresTable(startScoresTable, list, -1);
  renderStats(startBestCombo, startMaxLines);
  renderScoresTable(overlayScoresTable, list, -1);
  renderStats(overlayBestCombo, overlayMaxLines);
}

function resetRecords() {
  if (!confirm('¿Seguro que quieres borrar todos los récords?')) return;
  localStorage.removeItem(HS_KEY);
  localStorage.removeItem(STATS_KEY);
  refreshAllRecordViews();
}

let currentSkin = SKINS[localStorage.getItem('tetrisSkin')] ? localStorage.getItem('tetrisSkin') : 'retro';

function setSkin(name) {
  if (!SKINS[name]) return;
  currentSkin = name;
  localStorage.setItem('tetrisSkin', name);
  if (current) draw();
  if (next) drawNext();
}

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.floor(Math.random() * PIECE_COUNT) + 1;
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    combo++;
    if (combo > maxComboThisGame) maxComboThisGame = combo;
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    updateHUD();
  } else {
    combo = 0;
  }
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  merge();
  clearLines();
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function shade(hex, percent) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 0xff) + 255 * percent)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 0xff) + 255 * percent)));
  const b = Math.min(255, Math.max(0, Math.round((num & 0xff) + 255 * percent)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function roundedRectPath(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function drawBlockRetro(context, x, y, color, size) {
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
}

function drawBlockNeon(context, x, y, color, size) {
  const px = x * size + 1, py = y * size + 1, s = size - 2;
  context.shadowColor = color;
  context.shadowBlur = size * 0.6;
  context.fillStyle = 'rgba(10,10,20,0.85)';
  context.fillRect(px, py, s, s);
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.strokeRect(px + 1, py + 1, s - 2, s - 2);
  context.shadowBlur = 0;
}

function drawBlockPastel(context, x, y, color, size) {
  const px = x * size + 1, py = y * size + 1, s = size - 2, r = size * 0.25;
  roundedRectPath(context, px, py, s, s, r);
  context.fillStyle = color;
  context.fill();
  roundedRectPath(context, px + 2, py + 2, s - 4, s * 0.35, r * 0.6);
  context.fillStyle = 'rgba(255,255,255,0.35)';
  context.fill();
}

function drawBlockPixel(context, x, y, color, size) {
  const px = x * size + 1, py = y * size + 1, s = size - 2;
  context.fillStyle = color;
  context.fillRect(px, py, s, s);
  const dark = shade(color, -0.22);
  const light = shade(color, 0.22);
  const cell = s / 4;
  context.fillStyle = dark;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      if ((i + j) % 2 === 0) context.fillRect(px + i * cell, py + j * cell, cell, cell);
    }
  }
  context.fillStyle = light;
  context.fillRect(px, py, s, 3);
  context.fillRect(px, py, 3, s);
}

const BLOCK_RENDERERS = {
  retro: drawBlockRetro,
  neon: drawBlockNeon,
  pastel: drawBlockPastel,
  pixel: drawBlockPixel,
};

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const skin = SKINS[currentSkin];
  const color = skin.colors[colorIndex];
  context.save();
  context.globalAlpha = alpha ?? 1;
  BLOCK_RENDERERS[skin.render](context, x, y, color, size);
  context.restore();
}

function drawGrid() {
  ctx.strokeStyle = SKINS[currentSkin].grid;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = SKINS[currentSkin].bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  nextCtx.fillStyle = SKINS[currentSkin].bg;
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);

  const stats = loadStats();
  let statsChanged = false;
  if (maxComboThisGame > stats.bestCombo) { stats.bestCombo = maxComboThisGame; statsChanged = true; }
  if (lines > stats.maxLines) { stats.maxLines = lines; statsChanged = true; }
  if (statsChanged) saveStats(stats);

  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlayExtra.classList.remove('hidden');

  if (qualifiesForTop(score)) {
    pendingScoreSave = true;
    overlayNewRecord.classList.remove('hidden');
    playerNameInput.value = '';
    setTimeout(() => playerNameInput.focus(), 50);
  } else {
    pendingScoreSave = false;
    overlayNewRecord.classList.add('hidden');
  }

  renderScoresTable(overlayScoresTable, loadHighScores(), -1);
  renderStats(overlayBestCombo, overlayMaxLines);

  overlay.classList.remove('hidden');
}

function submitScore() {
  if (!pendingScoreSave) return;
  const name = playerNameInput.value.trim().slice(0, 12) || 'AAA';
  const { list, entry } = addHighScore(name, score);
  const idx = list.indexOf(entry);
  renderScoresTable(overlayScoresTable, list, idx);
  renderScoresTable(startScoresTable, list, -1);
  overlayNewRecord.classList.add('hidden');
  pendingScoreSave = false;
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    overlay.classList.add('hidden');
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlayExtra.classList.add('hidden');
    overlay.classList.remove('hidden');
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  combo = 0;
  maxComboThisGame = 0;
  pendingScoreSave = false;
  paused = false;
  gameOver = false;
  dropInterval = 1000;
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (!current) return;
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

startBtn.addEventListener('click', () => {
  startOverlay.classList.add('hidden');
  init();
});

saveScoreBtn.addEventListener('click', submitScore);
playerNameInput.addEventListener('keydown', e => {
  if (e.code === 'Enter') submitScore();
});

resetRecordsBtn.addEventListener('click', resetRecords);
resetRecordsBtnStart.addEventListener('click', resetRecords);

skinSelect.value = currentSkin;
skinSelect.addEventListener('change', e => setSkin(e.target.value));

refreshAllRecordViews();
