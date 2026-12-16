// Echo Hunt — spot the difference where every wrong click plants a new difference.
// 16 worlds x 20 levels = 320 levels; difference counts follow diffCount() below and
// add up to 2,720. Each scene holds 48 objects, so the campaign paints 15,360 of them.

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ data
const WORLDS = [
  ['Lantern Harbor', '#1b2a52', '#3a6ea5', '#f2c14e', ['#e4572e', '#f2c14e', '#7fb069', '#ece2d0', '#4ea5d9']],
  ['Mushroom Hollow', '#14261c', '#2e5e3f', '#a7c957', ['#bc4749', '#f2e8cf', '#a7c957', '#386641', '#e07a5f']],
  ['Paper Desert', '#3d2c1e', '#c08552', '#f4d58d', ['#bc6c25', '#dda15e', '#fefae0', '#606c38', '#9c6644']],
  ['Clockwork Attic', '#241f31', '#5c4d7d', '#e0aaff', ['#c77dff', '#ffcf56', '#90e0a8', '#e0e1dd', '#f07167']],
  ['Coral Reef', '#062a3a', '#0e6e8c', '#ffd166', ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f8f9fa']],
  ['Neon Alley', '#150a2e', '#3a1c71', '#ff5d8f', ['#ff5d8f', '#00f5d4', '#fee440', '#9b5de5', '#f15bb5']],
  ['Autumn Orchard', '#2e1a12', '#8c4a2f', '#f4a259', ['#bc4b51', '#f4a259', '#5b8e7d', '#f2cc8f', '#8cb369']],
  ['Frozen Observatory', '#0d1b2e', '#2a4d7f', '#a9d6e5', ['#a9d6e5', '#ffffff', '#5e60ce', '#ffd60a', '#90e0ef']],
  ['Bamboo Shrine', '#10231a', '#386641', '#f2e8cf', ['#6a994e', '#bc4749', '#f2e8cf', '#386641', '#dda15e']],
  ['Candy Volcano', '#33122b', '#7f2d5c', '#ffb4a2', ['#ff8fa3', '#ffc300', '#90e0a8', '#ffffff', '#ff5400']],
  ['Sunken Library', '#12202b', '#335c67', '#e9c46a', ['#e9c46a', '#2a9d8f', '#e76f51', '#f4f1de', '#577590']],
  ['Firefly Meadow', '#101d12', '#2d4a22', '#e9ff70', ['#e9ff70', '#70d6ff', '#ff70a6', '#ffd670', '#f1fa8c']],
  ['Porcelain City', '#1f2a44', '#4a6fa5', '#edf2f4', ['#edf2f4', '#8ecae6', '#ffb703', '#fb8500', '#219ebc']],
  ['Ember Foundry', '#26120c', '#7f3b1d', '#ffb703', ['#ffb703', '#fb8500', '#d00000', '#e5e5e5', '#6a040f']],
  ['Moonlit Bazaar', '#1c1430', '#4a306d', '#f9c74f', ['#f9c74f', '#90be6d', '#f3722c', '#43aa8b', '#f94144']],
  ['Crystal Summit', '#141b34', '#3d5a99', '#caf0f8', ['#caf0f8', '#90e0ef', '#ffc8dd', '#cdb4db', '#ffffff']],
];
const KINDS = ['tree', 'house', 'flower', 'star', 'moon', 'balloon', 'mushroom', 'boat',
  'lantern', 'crystal', 'fish', 'bird', 'sun', 'cloud', 'key', 'gem'];
const TRICKS = ['vanish', 'recolor', 'grow', 'shrink', 'rotate', 'swap', 'shift', 'stripes', 'mirror', 'twin'];
const COLS = 8, ROWS = 6, SLOTS = COLS * ROWS; // 48 objects per scene
const LEVELS_PER_WORLD = 20;
const PANEL = { y: 96, w: 560, h: 480, lx: 30, rx: 610 };

export const diffCount = (world, idx) => 5 + (idx % 5) + Math.floor(world / 4);

// ------------------------------------------------------------------ rng
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

// ------------------------------------------------------------------ state
const S = {
  mode: 'campaign', world: 0, idx: 0, seed: 1, objects: [], diffs: new Map(),
  found: new Set(), planted: 0, score: 0, combo: 0, hints: 3, timeLeft: 0,
  playing: false, paused: false, lens: false, mouse: null, reticle: 0,
  rings: [], ping: null, shake: 0, startedAt: 0, endlessRound: 0, toastUntil: 0,
};
const progress = JSON.parse(localStorage.getItem('echo-hunt-progress') || '{}');
const saveProgress = () => localStorage.setItem('echo-hunt-progress', JSON.stringify(progress));

// ------------------------------------------------------------------ audio
let audio = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.05) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is a garnish */ }
}

// ------------------------------------------------------------------ scenes
function buildScene(seed, world, nDiffs) {
  const r = rng(seed);
  const palette = WORLDS[world][4];
  const objects = [];
  for (let i = 0; i < SLOTS; i++) {
    const col = i % COLS, row = Math.floor(i / COLS);
    objects.push({
      slot: i,
      x: 40 + col * 68 + (r() - 0.5) * 16,
      y: 46 + row * 76 + (r() - 0.5) * 14,
      kind: pick(r, KINDS),
      color: pick(r, palette),
      accent: pick(r, palette),
      size: 17 + r() * 9,
      rot: (r() - 0.5) * 0.35,
    });
  }
  const order = [...objects.keys()].sort(() => r() - 0.5);
  const diffs = new Map();
  for (let k = 0; k < nDiffs; k++) {
    const slot = order[k];
    diffs.set(slot, makeTrick(r, objects[slot], palette));
  }
  return { objects, diffs };
}

function makeTrick(r, obj, palette) {
  const trick = pick(r, TRICKS);
  const t = { trick, planted: false };
  if (trick === 'recolor') { do { t.color = pick(r, palette); } while (t.color === obj.color); }
  if (trick === 'swap') { do { t.kind = pick(r, KINDS); } while (t.kind === obj.kind); }
  if (trick === 'shift') { t.dx = r() < 0.5 ? -20 : 20; t.dy = r() < 0.5 ? -14 : 14; }
  if (trick === 'rotate') t.drot = r() < 0.5 ? -0.75 : 0.75;
  return t;
}

// The right-hand picture is the left one with every unfound trick applied.
// A planted trick is exactly the same machinery — that is the whole point:
// a miss does not cost points, it grows the puzzle.
function rightVersion(obj) {
  const t = S.diffs.get(obj.slot);
  if (!t || S.found.has(obj.slot)) return obj;
  const o = { ...obj };
  switch (t.trick) {
    case 'vanish': o.hidden = true; break;
    case 'recolor': o.color = t.color; break;
    case 'grow': o.size *= 1.5; break;
    case 'shrink': o.size *= 0.52; break;
    case 'rotate': o.rot += t.drot; break;
    case 'swap': o.kind = t.kind; break;
    case 'shift': o.x += t.dx; o.y += t.dy; break;
    case 'stripes': o.stripes = true; break;
    case 'mirror': o.mirror = true; break;
    case 'twin': o.twin = true; break;
  }
  return o;
}

// ------------------------------------------------------------------ drawing
function drawKind(o) {
  const s = o.size;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.rot);
  if (o.mirror) ctx.scale(-1, 1);
  ctx.fillStyle = o.color; ctx.strokeStyle = o.accent; ctx.lineWidth = 2.5;
  const circle = (x, y, r, fill = true) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fill ? ctx.fill() : ctx.stroke(); };
  const tri = (x1, y1, x2, y2, x3, y3) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill(); };
  const rect = (x, y, w, h) => ctx.fillRect(x, y, w, h);
  switch (o.kind) {
    case 'tree': rect(-3, 2, 6, s); circle(0, -s * 0.5, s * 0.72); circle(-s * 0.45, -s * 0.1, s * 0.45); break;
    case 'house': rect(-s * 0.7, -s * 0.1, s * 1.4, s); tri(-s * 0.85, -s * 0.1, s * 0.85, -s * 0.1, 0, -s); ctx.fillStyle = o.accent; rect(-4, s * 0.25, 8, s * 0.65); break;
    case 'flower': for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; circle(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.42); } ctx.fillStyle = o.accent; circle(0, 0, s * 0.36); break;
    case 'star': ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); break;
    case 'moon': ctx.beginPath(); ctx.arc(0, 0, s * 0.85, Math.PI * 0.35, Math.PI * 1.65); ctx.arc(s * 0.5, -s * 0.18, s * 0.68, Math.PI * 1.55, Math.PI * 0.45, true); ctx.closePath(); ctx.fill(); break;
    case 'balloon': circle(0, -s * 0.35, s * 0.72); tri(-5, s * 0.3, 5, s * 0.3, 0, s * 0.55); ctx.beginPath(); ctx.moveTo(0, s * 0.55); ctx.quadraticCurveTo(7, s * 0.85, 0, s * 1.15); ctx.stroke(); break;
    case 'mushroom': ctx.beginPath(); ctx.arc(0, 0, s * 0.85, Math.PI, 0); ctx.fill(); ctx.fillStyle = o.accent; rect(-s * 0.28, 0, s * 0.56, s * 0.8); circle(-s * 0.35, -s * 0.4, 4); circle(s * 0.3, -s * 0.55, 3); break;
    case 'boat': tri(-s, s * 0.3, s, s * 0.3, s * 0.6, s * 0.85); ctx.fillRect(-s, s * 0.3, s * 2, 4); ctx.fillStyle = o.accent; tri(2, -s, 2, s * 0.2, s * 0.75, s * 0.2); rect(-2, -s, 4, s * 1.3); break;
    case 'lantern': ctx.beginPath(); ctx.ellipse(0, 0, s * 0.62, s * 0.85, 0, 0, 7); ctx.fill(); ctx.strokeStyle = o.accent; for (const f of [-0.4, 0, 0.4]) { ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(f) * s + 2, s * 0.85, 0, 0, 7); ctx.stroke(); } rect(-7, -s - 4, 14, 6); break;
    case 'crystal': tri(-s * 0.55, s * 0.8, 0, -s, s * 0.55, s * 0.8); ctx.fillStyle = o.accent; tri(0, -s, s * 0.55, s * 0.8, 0, s * 0.8); break;
    case 'fish': ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.55, 0, 0, 7); ctx.fill(); tri(s * 0.8, 0, s * 1.35, -s * 0.55, s * 1.35, s * 0.55); ctx.fillStyle = '#14213d'; circle(-s * 0.55, -s * 0.12, 3.5); break;
    case 'bird': ctx.beginPath(); ctx.ellipse(0, 0, s * 0.85, s * 0.55, -0.3, 0, 7); ctx.fill(); circle(s * 0.65, -s * 0.45, s * 0.38); ctx.fillStyle = o.accent; tri(s * 0.95, -s * 0.45, s * 1.4, -s * 0.3, s * 0.95, -s * 0.18); ctx.beginPath(); ctx.ellipse(-s * 0.1, -s * 0.15, s * 0.5, s * 0.28, -0.5, 0, 7); ctx.fill(); break;
    case 'sun': circle(0, 0, s * 0.62); ctx.strokeStyle = o.color; ctx.lineWidth = 4; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.78, Math.sin(a) * s * 0.78); ctx.lineTo(Math.cos(a) * s * 1.1, Math.sin(a) * s * 1.1); ctx.stroke(); } break;
    case 'cloud': circle(-s * 0.5, s * 0.15, s * 0.5); circle(0, -s * 0.2, s * 0.65); circle(s * 0.55, s * 0.15, s * 0.48); rect(-s * 0.95, s * 0.05, s * 1.9, s * 0.45); break;
    case 'key': circle(-s * 0.45, 0, s * 0.5, false); ctx.lineWidth = 5; ctx.strokeStyle = o.color; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s, 0); ctx.stroke(); rect(s * 0.55, 0, 5, s * 0.45); rect(s * 0.85, 0, 5, s * 0.6); break;
    case 'gem': tri(-s * 0.8, -s * 0.35, s * 0.8, -s * 0.35, 0, s); ctx.fillStyle = o.accent; tri(-s * 0.8, -s * 0.35, 0, -s * 0.35, 0, s); rect(-s * 0.55, -s * 0.75, s * 1.1, s * 0.4); break;
  }
  if (o.stripes) {
    ctx.strokeStyle = '#14213d'; ctx.lineWidth = 4;
    for (const f of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.moveTo(-s, f * s); ctx.lineTo(s, f * s - 6); ctx.stroke(); }
  }
  ctx.restore();
  if (o.twin) { const mini = { ...o, x: o.x + s * 1.15, y: o.y + s * 0.55, size: s * 0.45, twin: false }; drawKind(mini); }
}

function drawPanel(x0, mirrored, isRight) {
  const [name, sky, ground, glow] = WORLDS[S.world];
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x0, PANEL.y, PANEL.w, PANEL.h, 18); ctx.clip();
  const grad = ctx.createLinearGradient(0, PANEL.y, 0, PANEL.y + PANEL.h);
  grad.addColorStop(0, sky); grad.addColorStop(1, ground);
  ctx.fillStyle = grad; ctx.fillRect(x0, PANEL.y, PANEL.w, PANEL.h);
  // seeded backdrop: distant hills and drifting motes, identical on both sides
  const r = rng(S.seed * 7 + 13);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x0 + r() * PANEL.w, PANEL.y + PANEL.h * (0.78 + r() * 0.2), 90 + r() * 130, 0, 7); ctx.fill(); }
  ctx.fillStyle = glow;
  for (let i = 0; i < 46; i++) { ctx.globalAlpha = 0.25 + r() * 0.6; ctx.beginPath(); ctx.arc(x0 + r() * PANEL.w, PANEL.y + r() * PANEL.h * 0.7, 1.6, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (mirrored) { ctx.translate(x0 * 2 + PANEL.w, 0); ctx.scale(-1, 1); }
  for (const obj of S.objects) {
    const o = isRight ? rightVersion(obj) : obj;
    if (o.hidden) continue;
    ctx.save(); ctx.translate(x0, PANEL.y); drawKind(o); ctx.restore();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x0, PANEL.y, PANEL.w, PANEL.h, 18); ctx.stroke();
  ctx.fillStyle = '#cfd6ff'; ctx.font = '600 17px system-ui';
  ctx.fillText(isRight ? (mirrored ? 'Mirror picture' : 'Changed picture') : 'Original', x0 + 14, PANEL.y - 12);
  if (!isRight) ctx.fillText(name, x0 + PANEL.w - ctx.measureText(name).width - 14, PANEL.y - 12);
}

function draw() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  const bg = ctx.createLinearGradient(0, 0, 0, cv.height);
  bg.addColorStop(0, '#171c3d'); bg.addColorStop(1, '#10142b');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cv.width, cv.height);
  const dx = S.shake > 0 ? (Math.random() - 0.5) * S.shake : 0;
  ctx.save(); ctx.translate(dx, 0);
  drawPanel(PANEL.lx, false, false);
  drawPanel(PANEL.rx, S.mode === 'mirror', true);
  // found markers on both pictures
  for (const slot of S.found) {
    const o = S.objects[slot];
    for (const x0 of [PANEL.lx, PANEL.rx]) {
      const mx = S.mode === 'mirror' && x0 === PANEL.rx ? PANEL.w - o.x : o.x;
      ctx.strokeStyle = '#7bf1a8'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(x0 + mx, PANEL.y + o.y, o.size + 9, 0, 7); ctx.stroke();
      ctx.fillStyle = '#7bf1a8'; ctx.font = 'bold 15px system-ui';
      ctx.fillText('✓', x0 + mx + o.size + 4, PANEL.y + o.y - o.size - 2);
    }
  }
  // echo ping glow
  if (S.ping && performance.now() < S.ping.until) {
    const o = S.objects[S.ping.slot], pulse = 1 + Math.sin(performance.now() / 90) * 0.25;
    for (const x0 of [PANEL.lx, PANEL.rx]) {
      const mx = S.mode === 'mirror' && x0 === PANEL.rx ? PANEL.w - o.x : o.x;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x0 + mx, PANEL.y + o.y, (o.size + 16) * pulse, 0, 7); ctx.stroke();
    }
  }
  // expanding rings where a difference was found or planted
  const now = performance.now();
  S.rings = S.rings.filter((ring) => now - ring.t0 < 650);
  for (const ring of S.rings) {
    const f = (now - ring.t0) / 650;
    ctx.strokeStyle = ring.color; ctx.globalAlpha = 1 - f; ctx.lineWidth = 3;
    for (const x0 of [PANEL.lx, PANEL.rx]) {
      const mx = S.mode === 'mirror' && x0 === PANEL.rx ? PANEL.w - ring.x : ring.x;
      ctx.beginPath(); ctx.arc(x0 + mx, PANEL.y + ring.y, 12 + f * 46, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // keyboard reticle
  if (S.playing && !S.paused) {
    const o = S.objects[S.reticle];
    ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(PANEL.lx + o.x, PANEL.y + o.y, o.size + 13, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  // magnifier lens: redraw a zoomed patch of both panels under the cursor
  if (S.lens && S.mouse && S.playing) {
    const { x, y } = S.mouse, R = 92, Z = 2.1;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.clip();
    ctx.translate(x, y); ctx.scale(Z, Z); ctx.translate(-x, -y);
    drawPanel(PANEL.lx, false, false);
    drawPanel(PANEL.rx, S.mode === 'mirror', true);
    ctx.restore();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke();
  }
  if (S.paused) {
    ctx.fillStyle = 'rgba(10,12,32,0.66)'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Paused', cv.width / 2, cv.height / 2); ctx.textAlign = 'left';
  }
}

// ------------------------------------------------------------------ flow
function toast(msg, ms = 2600) {
  $('toast').textContent = msg;
  S.toastUntil = performance.now() + ms;
}

function hud() {
  const label = S.mode === 'campaign' ? `${S.world * LEVELS_PER_WORLD + S.idx + 1} / 320`
    : S.mode === 'endless' ? `Round ${S.endlessRound}`
    : S.mode[0].toUpperCase() + S.mode.slice(1);
  $('p-level').innerHTML = `Level <b>${label}</b>`;
  $('p-found').innerHTML = `Found <b>${S.found.size}/${S.diffs.size}</b>`;
  const t = Math.max(0, Math.ceil(S.timeLeft));
  $('p-time').innerHTML = S.mode === 'zen' ? 'Time <b>∞</b>' : `Time <b>${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</b>`;
  $('p-score').innerHTML = `Score <b>${S.score}</b>`;
  $('p-combo').innerHTML = `Combo <b>×${1 + Math.min(S.combo, 8)}</b>`;
  $('p-planted').innerHTML = `🌱 Planted <b>${S.planted}</b>`;
  $('b-hint').textContent = `💡 Hint (${S.hints})`;
}

function startLevel(mode, world, idx, seed, nDiffs) {
  S.mode = mode; S.world = world; S.idx = idx; S.seed = seed;
  const scene = buildScene(seed, world, nDiffs);
  S.objects = scene.objects; S.diffs = scene.diffs;
  S.found = new Set(); S.planted = 0; S.combo = 0; S.hints = 3;
  S.timeLeft = mode === 'rush' ? 90 : 55 + nDiffs * 14;
  S.playing = true; S.paused = false; S.rings = []; S.ping = null; S.reticle = 0;
  S.startedAt = performance.now();
  hideOverlay(); hud();
  toast(mode === 'mirror' ? 'The right picture is mirrored. Wrong clicks still plant new differences!'
    : 'Find every difference — but a wrong click plants a new one. 🌱');
}

const startCampaign = (world, idx) =>
  startLevel('campaign', world, idx, 100000 + world * 1000 + idx * 37, diffCount(world, idx));

function plantDifference() {
  // The signature move: a miss grows the puzzle instead of just costing points.
  const candidates = S.objects.filter((o) => !S.diffs.has(o.slot));
  if (!candidates.length || S.planted >= 6) return false;
  const r = rng((Math.random() * 1e9) | 0);
  const obj = candidates[Math.floor(r() * candidates.length)];
  const t = makeTrick(r, obj, WORLDS[S.world][4]);
  t.planted = true;
  S.diffs.set(obj.slot, t);
  S.planted++;
  S.rings.push({ x: obj.x, y: obj.y, t0: performance.now(), color: '#ff8fa3' });
  return true;
}

function pickSlot(slot) {
  if (!S.playing || S.paused) return;
  const obj = S.objects[slot];
  if (S.diffs.has(slot) && !S.found.has(slot)) {
    S.found.add(slot);
    S.combo++;
    const gained = 100 * (1 + Math.min(S.combo - 1, 8)) + (S.diffs.get(slot).planted ? 150 : 0);
    S.score += gained;
    S.rings.push({ x: obj.x, y: obj.y, t0: performance.now(), color: '#7bf1a8' });
    beep(620 + S.combo * 60, 0.14);
    if (S.diffs.get(slot).planted) toast('You found a difference you planted yourself. +150 bonus! 🌿');
    else if (S.combo > 0 && S.combo % 3 === 0) echoPing();
    if (S.found.size >= S.diffs.size) return winLevel();
  } else if (!S.found.has(slot)) {
    S.combo = 0; S.shake = 9;
    beep(160, 0.2, 'sawtooth', 0.04);
    if (S.mode !== 'zen' && plantDifference()) {
      toast('Wrong! 🌱 A brand-new difference just sprouted somewhere in the changed picture.');
    } else {
      S.timeLeft = Math.max(0, S.timeLeft - 5);
      toast('Wrong — five seconds gone.');
    }
  }
  hud();
}

function echoPing() {
  const left = [...S.diffs.keys()].filter((s) => !S.found.has(s));
  if (!left.length) return;
  S.ping = { slot: left[Math.floor(Math.random() * left.length)], until: performance.now() + 1400 };
  beep(1180, 0.25, 'sine', 0.035);
  toast('Echo ping! Three in a row made another difference glow. ✨');
}

function useHint() {
  if (!S.playing || S.paused || S.hints <= 0) return;
  const left = [...S.diffs.keys()].filter((s) => !S.found.has(s));
  if (!left.length) return;
  S.hints--; S.score = Math.max(0, S.score - 75);
  S.ping = { slot: left[0], until: performance.now() + 2200 };
  beep(940, 0.2); hud();
}

function winLevel() {
  S.playing = false;
  const secs = Math.round((performance.now() - S.startedAt) / 1000);
  const clean = S.planted === 0;
  const stars = clean ? 3 : S.planted <= 2 ? 2 : 1;
  S.score += Math.ceil(S.timeLeft) * 5 + (clean ? 300 : 0);
  beep(784, 0.18); setTimeout(() => beep(988, 0.18), 140); setTimeout(() => beep(1319, 0.3), 290);
  if (S.mode === 'campaign') {
    const key = `${S.world}-${S.idx}`;
    progress[key] = Math.max(progress[key] || 0, stars);
    saveProgress();
  }
  hud();
  const next = S.mode === 'campaign'
    ? (S.idx < LEVELS_PER_WORLD - 1 ? [S.world, S.idx + 1] : S.world < 15 ? [S.world + 1, 0] : null)
    : null;
  showCard(`
    <h2>${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} Level clear!</h2>
    <p>Found all ${S.diffs.size} differences in ${secs}s${S.planted ? `, including ${S.planted} you planted with wrong clicks` : ' without planting a single one — flawless gardening'}.</p>
    <p>Score <b>${S.score}</b>${clean ? ' · +300 clean-run bonus' : ''}</p>
    <div class="modes">
      ${next ? `<button id="m-next">▶ Next level<small>${WORLDS[next[0]][0]} ${next[1] + 1}</small></button>` : ''}
      ${S.mode === 'rush' || S.mode === 'endless' ? '<button id="m-again">▶ Keep going<small>Next scene, same run</small></button>' : ''}
      <button id="m-replay">↻ Replay<small>Same scene again</small></button>
      <button id="m-menu">☰ Menu<small>Modes and level map</small></button>
    </div>`);
  if (next) $('m-next').onclick = () => startCampaign(next[0], next[1]);
  const again = $('m-again');
  if (again) again.onclick = () => continueRun();
  $('m-replay').onclick = () => startLevel(S.mode, S.world, S.idx, S.seed, S.diffs.size - S.planted);
  $('m-menu').onclick = showMenu;
}

function continueRun() {
  if (S.mode === 'rush') {
    const w = Math.floor(Math.random() * 16);
    startLevel('rush', w, 0, (Math.random() * 1e9) | 0, 6);
    S.timeLeft = 90;
  } else {
    S.endlessRound++;
    const w = (S.endlessRound - 1) % 16;
    startLevel('endless', w, 0, 555000 + S.endlessRound * 131, Math.min(5 + S.endlessRound, 14));
  }
  hud();
}

function timeUp() {
  S.playing = false;
  beep(220, 0.4, 'triangle');
  showCard(`
    <h2>⏰ Time up</h2>
    <p>You found ${S.found.size} of ${S.diffs.size} differences${S.planted ? ` — and planted ${S.planted} extra along the way` : ''}.</p>
    <div class="modes">
      <button id="m-retry">↻ Try again<small>Same scene</small></button>
      <button id="m-menu2">☰ Menu<small>Modes and level map</small></button>
    </div>`);
  $('m-retry').onclick = () => startLevel(S.mode, S.world, S.idx, S.seed, S.diffs.size - S.planted);
  $('m-menu2').onclick = showMenu;
}

// ------------------------------------------------------------------ menus
function showCard(html) { $('card').innerHTML = html; $('overlay').style.display = 'flex'; }
function hideOverlay() { $('overlay').style.display = 'none'; }

function showMenu() {
  S.playing = false;
  const cleared = Object.keys(progress).length;
  showCard(`
    <h2>🌱 Echo Hunt</h2>
    <p>Spot every difference between the two pictures. The twist: <b>every wrong click plants a brand-new difference</b> somewhere in the changed picture — up to 6 per level — so guessing literally grows the puzzle. Find 3 in a row and an echo ping glows on another one.</p>
    <p><b>320 levels · 16 worlds · 2,720 differences · 10 trick types · 15,360 painted objects</b><br>Campaign cleared: ${cleared} / 320</p>
    <div class="modes">
      <button id="m-campaign">🗺 Campaign<small>16 worlds × 20 levels, stars saved</small></button>
      <button id="m-rush">⚡ Rush 90<small>Chain scenes against one 90-second clock</small></button>
      <button id="m-daily">📅 Daily Echo<small>One seeded scene for today, same for everyone</small></button>
      <button id="m-endless">♾ Endless<small>Scenes keep coming, differences keep growing</small></button>
      <button id="m-mirror">🪞 Mirror Mayhem<small>The changed picture is flipped left-right</small></button>
      <button id="m-zen">🍃 Zen Garden<small>No clock, misses cost nothing</small></button>
    </div>
    <p>World: <select id="m-world">${WORLDS.map((w, i) => `<option value="${i}">${i + 1}. ${w[0]}</option>`).join('')}</select></p>
    <div id="levels"></div>`);
  const renderLevels = () => {
    const w = Number($('m-world').value);
    $('levels').innerHTML = Array.from({ length: LEVELS_PER_WORLD }, (_, i) => {
      const st = progress[`${w}-${i}`] || 0;
      return `<button data-i="${i}" class="${st ? 'done' : ''}">${i + 1}${st ? ' ' + '★'.repeat(st) : ''}</button>`;
    }).join('');
    for (const b of $('levels').children) b.onclick = () => startCampaign(w, Number(b.dataset.i));
  };
  $('m-world').onchange = renderLevels;
  renderLevels();
  $('m-campaign').onclick = () => startCampaign(0, 0);
  $('m-rush').onclick = () => { S.score = 0; continueRunAs('rush'); };
  $('m-endless').onclick = () => { S.score = 0; S.endlessRound = 1; startLevel('endless', 0, 0, 555131, 6); };
  $('m-daily').onclick = () => {
    const d = new Date();
    const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    startLevel('daily', seed % 16, 0, seed, 9);
  };
  $('m-mirror').onclick = () => startLevel('mirror', Math.floor(Math.random() * 16), 0, (Math.random() * 1e9) | 0, 8);
  $('m-zen').onclick = () => startLevel('zen', Math.floor(Math.random() * 16), 0, (Math.random() * 1e9) | 0, 7);
}
function continueRunAs(mode) { S.mode = mode; continueRun(); }

// ------------------------------------------------------------------ input
function canvasPos(ev) {
  const r = cv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * cv.width / r.width, y: (ev.clientY - r.top) * cv.height / r.height };
}
cv.addEventListener('pointermove', (ev) => { S.mouse = canvasPos(ev); });
cv.addEventListener('pointerdown', (ev) => {
  if (!S.playing || S.paused) return;
  const p = canvasPos(ev);
  let px = null;
  if (p.x >= PANEL.lx && p.x <= PANEL.lx + PANEL.w) px = p.x - PANEL.lx;
  else if (p.x >= PANEL.rx && p.x <= PANEL.rx + PANEL.w) {
    px = p.x - PANEL.rx;
    if (S.mode === 'mirror') px = PANEL.w - px;
  }
  if (px === null || p.y < PANEL.y || p.y > PANEL.y + PANEL.h) return;
  const py = p.y - PANEL.y;
  let best = -1, bestD = 1e9;
  for (const o of S.objects) {
    const d = Math.hypot(o.x - px, o.y - py);
    if (d < bestD) { bestD = d; best = o.slot; }
  }
  if (best >= 0 && bestD < 46) { S.reticle = best; pickSlot(best); }
});
window.addEventListener('keydown', (ev) => {
  if (!S.playing) return;
  const col = S.reticle % COLS, row = Math.floor(S.reticle / COLS);
  if (ev.key === 'ArrowLeft') S.reticle = row * COLS + Math.max(0, col - 1);
  else if (ev.key === 'ArrowRight') S.reticle = row * COLS + Math.min(COLS - 1, col + 1);
  else if (ev.key === 'ArrowUp') S.reticle = Math.max(0, row - 1) * COLS + col;
  else if (ev.key === 'ArrowDown') S.reticle = Math.min(ROWS - 1, row + 1) * COLS + col;
  else if (ev.key === 'Enter' || ev.key === ' ') pickSlot(S.reticle);
  else if (ev.key.toLowerCase() === 'h') useHint();
  else if (ev.key.toLowerCase() === 'p') togglePause();
  else return;
  ev.preventDefault();
});
function togglePause() { if (S.playing) { S.paused = !S.paused; $('b-pause').textContent = S.paused ? '▶ Resume' : '⏸ Pause'; } }
$('b-hint').onclick = useHint;
$('b-pause').onclick = togglePause;
$('b-menu').onclick = showMenu;
$('b-lens').onclick = () => { S.lens = !S.lens; $('b-lens').classList.toggle('on', S.lens); };

// ------------------------------------------------------------------ loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (S.playing && !S.paused && S.mode !== 'zen') {
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; hud(); timeUp(); }
    else hud();
  }
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 30);
  if (S.toastUntil && now > S.toastUntil) { $('toast').textContent = ''; S.toastUntil = 0; }
  draw();
  requestAnimationFrame(frame);
}

// Screenshot / demo entry points: ?shot=menu|play|planted|mirror
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'play' || shot === 'planted') {
  startCampaign(4, 7);
  const slots = [...S.diffs.keys()];
  for (const s of slots.slice(0, 3)) { S.found.add(s); }
  S.score = 1250; S.combo = 3;
  if (shot === 'planted') { plantDifference(); plantDifference(); toast('Wrong! 🌱 A brand-new difference just sprouted somewhere in the changed picture.', 999999); }
  hud();
} else if (shot === 'mirror') {
  startLevel('mirror', 5, 0, 424242, 8);
} else {
  startCampaign(0, 0);
  showMenu();
}
requestAnimationFrame(frame);
