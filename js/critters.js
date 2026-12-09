// Pets and toys for the inside view, drawn from simple shapes every frame so they can walk, run, wag,
// look around, sit, nap and play. Everything faces left; flip mirrors it. (sx, sy) is the spot on the floor.
import { Iso, hex, mix, shade, hash } from './pixel.js';

const C = (s) => hex(s);
const INK = C('#241a16');

// Body plans, in pixels: body length and height, leg length, head radius, snout length.
export const SPECIES = {
  dog: { kind: 'dog', len: 12, h: 6, leg: 4, r: 3.5, snout: 3, ears: 'flop', earLen: 3, tail: 'wag', tailLen: 5,
    c: { main: '#8b5a3c', dark: '#5e3a24', light: '#a8774f', belly: '#a8774f' } },
  dachshund: { kind: 'dog', len: 16, h: 5, leg: 2, r: 3, snout: 4, ears: 'flop', earLen: 4, tail: 'wag', tailLen: 5,
    c: { main: '#9a4a2a', dark: '#6a2f17', light: '#b8643a', belly: '#b8643a' } },
  corgi: { kind: 'dog', len: 13, h: 5, leg: 2, r: 3.5, snout: 3, ears: 'point', earLen: 4, tail: 'stub',
    c: { main: '#d9783a', dark: '#a9551f', light: '#eb9a5c', belly: '#f3ece0', muzzle: '#f3ece0', socks: '#f3ece0', chest: '#f3ece0' } },
  poodle: { kind: 'dog', len: 11, h: 6, leg: 6, r: 3.5, snout: 3, ears: 'flop', earLen: 4, fluffy: true, tail: 'pom', tailLen: 4,
    c: { main: '#efe6d6', dark: '#c9c1b3', light: '#fffaf0', belly: '#e2d8c6' } },
  husky: { kind: 'dog', len: 14, h: 7, leg: 5, r: 4, snout: 3, ears: 'point', earLen: 3, tail: 'curl',
    c: { main: '#8a919a', dark: '#4c5259', light: '#a9b0b8', belly: '#f3ece0', muzzle: '#f3ece0', chest: '#f3ece0', socks: '#f3ece0', eye: '#4f9fd6' } },
  golden: { kind: 'dog', len: 14, h: 7, leg: 5, r: 4, snout: 3, ears: 'flop', earLen: 4, tail: 'plume', tailLen: 6,
    c: { main: '#dcae55', dark: '#b07f2f', light: '#eac77a', belly: '#eac77a' } },
  cat: { kind: 'cat', len: 11, h: 5, leg: 4, r: 3.5, snout: 1, ears: 'point', earLen: 2, tail: 'cat', tailLen: 8, stripes: true,
    c: { main: '#d98c3f', dark: '#a8652a', light: '#eaa95e', belly: '#f0c48a', muzzle: '#f0c48a', inner: '#e6a0a0' } },
  bunny: { kind: 'bunny', len: 9, h: 7, leg: 1, r: 3.5, snout: 1, ears: 'bunny', tail: 'puff',
    c: { main: '#efe6d6', dark: '#c9c1b3', light: '#fffaf0', belly: '#fffaf0', inner: '#e6a0a0' } },
};
for (const s of Object.values(SPECIES)) for (const k of Object.keys(s.c)) s.c[k] = C(s.c[k]);

const GEAR_COLORS = {
  collar: C('#c0392b'), tag: C('#e8b23a'), bandana: C('#3d6fb4'), dot: C('#efe6d6'), bowtie: C('#6b2d5c'),
  bow: C('#ef7fa8'), bowDark: C('#c9577f'), hatA: C('#4f9fd6'), hatB: C('#f2d14a'), pom: C('#ef7fa8'),
  crown: C('#e8b23a'), crownHi: C('#ffe08a'), jewel: C('#c0392b'), shades: C('#141416'), glint: C('#9aa0a6'),
};

/* ---------- a small layer: draw shapes in local coordinates, then outline and stamp ---------- */

function layer() {
  const px = new Map();
  const key = (x, y) => `${x},${y}`;
  const api = {
    put(x, y, c) { if (c) px.set(key(Math.round(x), Math.round(y)), [Math.round(x), Math.round(y), c]); },
    ellipse(cx, cy, rx, ry, color) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35);
          if (dx * dx + dy * dy <= 1) api.put(x, y, typeof color === 'function' ? color(x - cx, y - cy) : color);
        }
    },
    rect(x0, y0, x1, y1, color) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) api.put(x, y, color); },
    // stamp onto the frame: an ink outline around the silhouette, then the pixels
    stamp(P, sx, sy, flip, s = 1, outline = INK) {
      const has = (x, y) => px.has(key(x, y));
      const plot = (x, y, c, a = 1) => {
        const X = sx + (flip ? -x : x) * s, Y = sy - y * s;
        for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) P.set(X + i, Y - j, c, a);
      };
      if (outline) for (const [x, y] of px.values()) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(x + dx, y + dy) && y + dy >= 0) plot(x + dx, y + dy, outline, 0.85);
      }
      for (const [x, y, c] of px.values()) plot(x, y, c);
    },
  };
  return api;
}

function shadow(P, sx, sy, rx, s, lift) {
  const w = Math.max(2, rx - lift * 0.5);
  for (let x = -Math.ceil(w); x <= Math.ceil(w); x++) {
    const a = 0.28 * (1 - Math.abs(x) / (w + 1));
    for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) P.set(sx + x * s + i, sy + 1 * s - j, C('#000000'), a);
  }
}

/**
 * Draw a pet. pose: stand | walk | run | sit | lie | bow | scratch | hop.
 * phase: leg cycle; t: seconds alive (for wags and blinks); look: head offset (-1 down, 1 up);
 * shake: side-to-side head shake (tug of war); eyes: open | closed; tongue: panting; lift: pixels off the floor;
 * gear: { neck, head, face } accessory ids; s: pixel scale (shop tiles draw bigger).
 * Returns the screen spot just above the head (for z's).
 */
export function drawCritter(P, id, sx, sy, o = {}) {
  const sp = SPECIES[id] || SPECIES.dog;
  const { flip = false, pose = 'stand', phase = 0, t = 0, look = 0, shake = 0, eyes = 'open', tongue = false, lift = 0, gear = {}, s = 1, wagHz } = o;
  const c = sp.c, L = sp.len, Hh = sp.h, r = sp.r;
  const g = layer();
  const bunny = sp.kind === 'bunny', cat = sp.kind === 'cat';
  const moving = pose === 'walk' || pose === 'run';
  const run = pose === 'run';
  const leg = pose === 'lie' ? 0 : sp.leg;
  const bounce = run ? Math.round(Math.abs(Math.sin(phase)) * 1) : 0;
  const ly = lift + bounce; // everything above the feet rises with a hop or a gallop

  // body placement per pose
  let bx = 0, by = leg + Hh / 2 + ly, brx = L / 2, bry = Hh / 2;
  let hx = -L / 2 - r * 0.3, hy = leg + Hh + r * 0.2 + ly;
  if (run) { brx += 1; hx -= 1; hy -= 0.5; }
  if (pose === 'sit') { bx = L * 0.12; by = sp.leg * 0.35 + Hh / 2 + 1; brx = L * 0.36; bry = Hh / 2 + 1; hx = -L * 0.3 - r * 0.2; hy = sp.leg + Hh + 2 + r * 0.3; }
  if (pose === 'lie') { by = Hh / 2 - 0.5 + ly; brx = L / 2 + 0.5; hx = -L / 2 - r * 0.2; hy = Hh * 0.55 + r * 0.4 + ly; }
  if (pose === 'bow') { by = sp.leg * 0.7 + Hh / 2; hy = sp.leg * 0.35 + Hh + r * 0.1; hx = -L / 2 - r * 0.5; }
  if (pose === 'scratch') { bx = 1; by = sp.leg + Hh / 2 + 2; brx = L * 0.3; bry = Hh / 2 + 2.5; hx = -L * 0.25; hy = sp.leg + Hh + r + 3; }
  if (bunny) {
    bx = 1; by = Hh / 2 + ly; brx = L / 2; bry = Hh / 2;
    hx = -L / 2 + 0.5; hy = Hh * 0.8 + ly;
    if (pose === 'hop') { brx += 1; bry -= 1; hx -= 1; }
    if (pose === 'lie') { bry -= 1; by -= 1; hy -= 1.5; }
  }
  hy += look + (pose === 'lie' ? 0 : 0);
  hx += shake;

  const bodyColor = (dx, dy) => {
    if (sp.stripes && dy > -bry * 0.4 && Math.round(bx + dx) % 3 === 0) return c.dark;
    if (c.chest && dx < -brx * 0.55 && dy < bry * 0.3) return c.chest;
    if (dy < -bry * 0.45) return c.belly;
    if (dy > bry * 0.5) return id === 'husky' ? c.dark : c.light;
    return c.main;
  };

  // legs: two near, two far; a trot when walking, a gallop when running
  const legAt = (x, off, near, len = leg, top = by) => {
    const swing = moving ? Math.sin(phase + off) * (run ? 2 : 1) : 0;
    const up = moving && Math.cos(phase + off) > 0.35 ? 1 : 0;
    const col = near ? c.main : c.dark;
    const x0 = Math.round(x + swing);
    const w = sp.fluffy ? 1 : 2;
    for (let y = up + (len === leg ? ly - bounce : 0); y <= top; y++) for (let i = 0; i < w; i++) {
      const foot = y <= up + 1 + (len === leg ? ly - bounce : 0);
      g.put(x0 + i, y, foot && c.socks ? c.socks : foot && sp.fluffy ? c.light : col);
    }
    if (sp.fluffy) g.ellipse(x0, up + 1, 1.2, 1, c.light); // poodle pom cuffs
  };
  const frontX = -L / 2 + 1.5, backX = L / 2 - 3;
  const gallop = run ? [0, 0.6, Math.PI, Math.PI + 0.6] : [0, Math.PI, Math.PI, 0];

  // tail, behind the body
  const tailBaseX = bx + brx - 0.5, tailBaseY = by + bry * 0.4;
  const wag = Math.sin(t * (wagHz || (moving ? 9 : 6)));
  const tailLine = (len, a0, curve, color, thick = 1, tip = null) => {
    let x = tailBaseX, y = tailBaseY, a = a0;
    for (let i = 0; i < len; i++) {
      x += Math.cos(a); y += Math.sin(a); a += curve;
      const col = tip && i >= len - 2 ? tip : color;
      g.put(x, y, col);
      if (thick > 1) g.put(x, y - 1, i % 2 ? c.light : col);
    }
    return [x, y];
  };
  if (!bunny && pose !== 'lie') {
    if (sp.tail === 'wag') tailLine(sp.tailLen, 0.9 + wag * 0.45, -0.08, c.main);
    if (sp.tail === 'plume') tailLine(sp.tailLen, 0.7 + wag * 0.4, -0.1, c.main, 2);
    if (sp.tail === 'pom') { const [x, y] = tailLine(sp.tailLen, 1.15 + wag * 0.3, 0, c.main); g.ellipse(x, y + 0.5, 1.6, 1.6, c.light); }
    if (sp.tail === 'cat') tailLine(sp.tailLen, 0.15 + Math.sin(t * 1.4) * 0.1, 0.17, c.main, 1, c.dark);
  }
  if (!bunny && pose === 'lie') { // tail curled on the floor
    tailLine(sp.tailLen || 3, -0.1 + wag * (cat ? 0.1 : 0.25), -0.12, c.main);
  }

  // far legs, then body, then near legs
  if (!bunny && pose !== 'lie') {
    if (pose === 'sit') {
      legAt(frontX + 1.5 + L * 0.08, 0, false, leg, by + 1);
    } else if (pose === 'bow') {
      g.rect(Math.round(-L / 2 - 2), 0, Math.round(-L / 2), 0, c.dark);
      legAt(backX + 1.5, 0, false);
    } else if (pose === 'scratch') {
      legAt(backX, 0, false);
    } else {
      legAt(frontX + 1.5, gallop[1], false);
      legAt(backX + 1.5, gallop[3], false);
    }
  }
  if (bunny) {
    g.ellipse(bx + brx - 2.5, 0.8 + (pose === 'hop' ? ly : 0), 2.5, 1, c.dark); // big hind foot
  }

  if (sp.fluffy && pose !== 'lie') {
    for (const [dx, dy, rr] of [[-brx + 1.5, 0.8, 2.6], [0, 1, 2.4], [brx - 1.5, 0.5, 2.6], [-brx * 0.3, -0.5, 2.2], [brx * 0.4, -0.5, 2.2]])
      g.ellipse(bx + dx, by + dy, rr, rr, (ex, ey) => (ey > 1 ? c.light : ey < -1 ? c.dark : c.main));
  } else if (pose === 'bow') {
    g.ellipse(bx - L / 4, by - 1, L / 4 + 1.5, bry, bodyColor);
    g.ellipse(bx + L / 4, by + 1, L / 4 + 1.5, bry, bodyColor);
  } else {
    g.ellipse(bx, by, brx, bry, bodyColor);
  }
  if (bunny && sp.tail === 'puff') g.ellipse(bx + brx + 0.3, by + 0.5, 1.6, 1.6, c.light);
  if (sp.tail === 'stub' && pose !== 'lie') g.rect(Math.round(bx + brx), Math.round(by + 1), Math.round(bx + brx) + 1, Math.round(by + 2), c.main);
  if (sp.tail === 'curl' && pose !== 'lie') { // husky: curled over the back
    const cx = bx + brx - 2 + wag * 0.5, cy = by + bry + 1.5;
    for (let a = -0.4; a < 4.4; a += 0.35) g.put(cx + Math.cos(a) * 2.4 * (1 - a / 12), cy + Math.sin(a) * 1.7, a > 3.2 ? c.belly : c.main);
  }

  if (!bunny && pose !== 'lie') {
    if (pose === 'sit') {
      g.ellipse(bx + brx * 0.45, 1.6, 2.6, 2, (dx, dy) => (dy < -0.5 ? c.dark : c.main)); // haunch
      legAt(frontX + L * 0.08, 0, true, leg, by + 1);
    } else if (pose === 'bow') {
      g.rect(Math.round(-L / 2 - 3), 0, Math.round(-L / 2 - 1), 1, c.main);
      legAt(backX, 0, true);
    } else if (pose === 'scratch') {
      legAt(backX - 1, 0, true);
      const up = Math.sin(t * 10) > 0 ? 1 : 0;
      g.rect(Math.round(hx - 1), Math.round(hy - r - 1 + up), Math.round(hx), Math.round(hy - r + up), c.main); // paws on the post
      g.rect(Math.round(hx + 1), Math.round(hy - r - 2 - up), Math.round(hx + 2), Math.round(hy - r - 1 - up), c.dark);
    } else {
      legAt(frontX, gallop[0], true);
      legAt(backX, gallop[2], true);
    }
  }
  if (pose === 'lie' && !bunny) { // front paws stretched out
    g.rect(Math.round(-L / 2 - 2), 0, Math.round(-L / 2), 1, c.socks || c.main);
  }
  if (bunny) {
    g.rect(Math.round(hx + 0.5), Math.round(ly), Math.round(hx + 1.5), Math.round(ly + 0.6), c.main); // front paws
  }

  // ears behind the head
  const earFlap = run ? Math.round(Math.sin(phase * 2)) : 0;
  const pointEar = (x, near) => {
    const n = sp.earLen;
    for (let i = 0; i <= n; i++) {
      const w = Math.max(1, Math.round(2.2 * (1 - i / (n + 1))));
      for (let j = 0; j < w; j++) g.put(x + j + (run ? 1 : 0) * (i > n / 2 ? 1 : 0), hy + r * 0.55 + i, !near ? c.dark : cat && j === 0 && i < n ? c.inner || c.main : c.main);
    }
  };
  if (sp.ears === 'point') pointEar(hx - r * 0.35 - 0.5, false);
  if (sp.ears === 'bunny') {
    const lean = pose === 'hop' || run ? 1.5 : pose === 'lie' ? 3 : 0;
    const flat = pose === 'lie';
    g.ellipse(hx + 2.2 + lean, hy + r + (flat ? 0.5 : 2.6), flat ? 3.4 : 1.1, flat ? 1 : 3.4, c.dark);
  }

  // head
  const headColor = (dx, dy) => {
    if (id === 'husky' && dy < 0.2) return c.belly;
    if (id === 'husky' && dy > r * 0.45) return c.dark;
    if (sp.stripes && dy > r * 0.4 && Math.round(hx + dx) % 2 === 0) return c.dark;
    return dy > r * 0.5 ? c.light : c.main;
  };
  if (sp.fluffy) {
    g.ellipse(hx, hy, r, r * 0.92, headColor);
    g.ellipse(hx + 0.5, hy + r * 0.8, 2.2, 1.6, c.light); // topknot
  } else {
    g.ellipse(hx, hy, r, r * 0.92, headColor);
  }
  // snout and nose
  const tipX = hx - r * 0.7 - sp.snout * 0.9;
  if (sp.snout > 1) {
    g.ellipse(hx - r * 0.7 - sp.snout * 0.35, hy - r * 0.38, sp.snout * 0.55 + 0.6, r * 0.42, c.muzzle || c.main);
    g.put(tipX, hy - r * 0.15, INK);
    g.put(tipX + 1, hy - r * 0.15, INK);
    if (tongue) { g.put(tipX + 1.5, hy - r * 0.75, C('#e5707a')); g.put(tipX + 1.5, hy - r * 0.75 - 1, C('#e5707a')); }
  } else {
    g.put(hx - r + 0.2, hy - 0.5, c.inner || C('#e6a0a0')); // little pink nose
    if (cat) { g.put(hx - r - 1, hy - 0.5, C('#efe6d6')); g.put(hx - r - 1, hy - 1.5, C('#efe6d6')); } // whiskers
  }
  // eye (with a blink now and then)
  const ex = hx - r * 0.35, ey = hy + r * 0.18;
  const blink = (t % 3.7) < 0.14;
  if (eyes === 'closed' || blink) { g.put(ex, ey - 0.5, INK); g.put(ex + 1, ey - 0.5, INK); }
  else { g.put(ex, ey, c.eye || INK); if (s > 1 || r >= 4) g.put(ex, ey + 1, c.eye ? INK : c.main); }

  // near ears
  if (sp.ears === 'point') pointEar(hx + r * 0.05, true);
  if (sp.ears === 'flop') {
    const n = sp.earLen;
    g.ellipse(hx + r * 0.35 + earFlap, hy - r * 0.05 - (n - 3) * 0.5, sp.fluffy ? 1.7 : 1.2, n * 0.6 + 0.6, sp.fluffy ? c.light : c.dark);
  }
  if (sp.ears === 'bunny') {
    const lean = pose === 'hop' ? 1.5 : pose === 'lie' ? 3 : 0;
    const flat = pose === 'lie';
    g.ellipse(hx + 0.8 + lean, hy + r + (flat ? 0 : 3), flat ? 3.4 : 1.1, flat ? 1 : 3.6, (dx) => (Math.abs(dx) < 0.6 && !flat ? c.inner : c.main));
  }

  // accessories
  const nx = hx + r * 0.55, ny = hy - r * 0.8;
  const tx = hx + r * 0.05, ty = hy + r * 0.92 + 1;
  if (gear.neck === 'collar') { g.rect(Math.round(nx), Math.round(ny - 1), Math.round(nx) + 1, Math.round(ny + 1), GEAR_COLORS.collar); g.put(nx, ny - 2, GEAR_COLORS.tag); }
  if (gear.neck === 'bandana') {
    [[-1.5, 0, 2.5], [-1, -1, 2], [-0.5, -2, 1.5], [0, -3, 1], [0.5, -4, 0.5]].forEach(([x0, dy, x1], i) => {
      for (let x = Math.round(nx + x0); x <= Math.round(nx + x1); x++) g.put(x, ny + dy, (x + i) % 3 === 0 ? GEAR_COLORS.dot : GEAR_COLORS.bandana);
    });
  }
  if (gear.neck === 'bowtie') {
    for (const [dx, dy] of [[-1, 1], [-1, 0], [-1, -1], [0, 0], [1, 1], [1, 0], [1, -1]]) g.put(nx - 0.5 + dx, ny - 0.5 + dy, dx === 0 ? GEAR_COLORS.collar : GEAR_COLORS.bowtie);
  }
  if (gear.face === 'shades') {
    g.rect(Math.round(ex - 1), Math.round(ey), Math.round(ex + 1), Math.round(ey + 1), GEAR_COLORS.shades);
    g.put(ex - 2, ey + 1, GEAR_COLORS.shades);
    g.put(ex, ey + 1, GEAR_COLORS.glint);
  }
  if (gear.head === 'bow') {
    g.rect(Math.round(tx - 2), Math.round(ty), Math.round(tx - 1), Math.round(ty + 1), GEAR_COLORS.bow);
    g.rect(Math.round(tx + 1), Math.round(ty), Math.round(tx + 2), Math.round(ty + 1), GEAR_COLORS.bow);
    g.put(tx, ty + 0.5, GEAR_COLORS.bowDark);
  }
  if (gear.head === 'hat') {
    [[-1, 1], [-1, 1], [-0.5, 0.5], [0, 0]].forEach(([x0, x1], i) => {
      for (let x = Math.round(tx + x0); x <= Math.round(tx + x1); x++) g.put(x, ty + i, i % 2 ? GEAR_COLORS.hatB : GEAR_COLORS.hatA);
    });
    g.put(tx, ty + 4, GEAR_COLORS.pom);
  }
  if (gear.head === 'crown') {
    g.rect(Math.round(tx - 2), Math.round(ty), Math.round(tx + 1), Math.round(ty), GEAR_COLORS.crown);
    for (const dx of [-2, -0.5, 1]) g.put(tx + dx, ty + 1, GEAR_COLORS.crownHi);
    g.put(tx - 0.5, ty, GEAR_COLORS.jewel);
  }

  shadow(P, sx, sy, (bunny ? L / 2 : L / 2 + 1), s, lift);
  g.stamp(P, sx, sy, flip, s, mix(c.dark, INK, 0.65));
  const topY = Math.max(hy + r + (sp.ears === 'bunny' ? 6 : sp.earLen || 1), ty + 4);
  return [sx + (flip ? -hx : hx) * s, sy - topY * s];
}

/** Little z's floating up from a sleeping pet. */
export function drawZs(P, x, y, t, s = 1) {
  const Z = ['###', '.#.', '###'];
  for (let i = 0; i < 2; i++) {
    const k = (t * 0.45 + i * 0.5) % 1;
    const ox = Math.round(x + (2 + k * 4) * s), oy = Math.round(y - (1 + k * 8) * s);
    Z.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === '#') for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) P.set(ox + c * s + a, oy + r * s + b, C('#d7deea'), 1 - k);
    }));
  }
}

/* ---------- toys ---------- */

/**
 * Draw a toy at a spot on the floor. k: the room's iso scale (2 inside), s: pixel scale for the small ones.
 * spin: how far a ball has rolled; wiggle: a rope being tugged.
 */
export function drawToy(P, id, sx, sy, { s = 1, k = 2, spin = 0, wiggle = 0, t = 0 } = {}) {
  const g = layer();
  if (id === 'ball') {
    g.ellipse(0, 2, 2, 2, (dx, dy) => (dy < -0.8 ? C('#9fb52c') : dy > 1 ? C('#e2f06a') : C('#c6dd3f')));
    for (let i = -1; i <= 1; i++) g.put(Math.cos(spin + i * 0.6) * 1.6, 2 + Math.sin(spin + i * 0.6) * 1.3, C('#f6f6ea'));
  }
  if (id === 'yarn') {
    g.ellipse(0, 2.3, 2.4, 2.3, (dx, dy) => (Math.round(dx * Math.cos(spin) + dy * Math.sin(spin) + 9) % 2 ? C('#c4547c') : C('#e07aa0')));
    for (let i = 0; i < 4; i++) g.put(3 + i, i < 2 ? 0 : 1 - (i % 2), C('#e07aa0'));
  }
  if (id === 'rope') {
    for (let x = -4; x <= 4; x++) {
      const y = 1 + Math.round(Math.sin(x * 0.7 + wiggle) * (wiggle ? 0.8 : 0));
      g.put(x, y, (x + 10) % 3 === 0 ? C('#b33b3b') : C('#efe6d6'));
      g.put(x, y + 1, (x + 11) % 3 === 0 ? C('#8a2b2b') : C('#d8cbb3'));
    }
    g.ellipse(-5, 1.5, 1.3, 1.3, C('#b33b3b'));
    g.ellipse(5, 1.5 + Math.round(Math.sin(wiggle) * (wiggle ? 1 : 0)), 1.3, 1.3, C('#b33b3b'));
  }
  if (id === 'bone') {
    g.rect(-3, 1, 3, 2, C('#f3ece0'));
    for (const x of [-4, 4]) { g.ellipse(x, 0.8, 1.1, 1.1, C('#f3ece0')); g.ellipse(x, 2.4, 1.1, 1.1, C('#e2d8c6')); }
  }
  if (id === 'carrot') {
    for (let x = -3; x <= 2; x++) { g.put(x, 1, C('#e07a2a')); if (x > -2) g.put(x, 2, x === 0 ? C('#c4621c') : C('#f0913d')); }
    g.put(3, 2, C('#4f8a3a')); g.put(4, 3, C('#6aa84a')); g.put(3, 3, C('#4f8a3a')); g.put(4, 1, C('#6aa84a'));
  }
  if (id === 'post' || id === 'bed') {
    // these two are furniture-sized: drawn in the room's own iso projection
    const iso = new Iso(P, sx, sy, k * s);
    if (id === 'post') {
      iso.box(-1.25, -1.25, 0, 2.5, 2.5, 0.75, { top: C('#c9b48d'), left: C('#a8926c'), right: C('#8f7b58') });
      iso.box(-0.5, -0.5, 0.75, 1, 1, 6, { top: C('#d8c39a'), left: C('#c8ad7c'), right: C('#a88f63'),
        leftFn: (u, v, x, y, uf, vf) => ((vf * 3) % 1 < 0.34 ? C('#b39a6c') : null),
        rightFn: (u, v, x, y, uf, vf) => ((vf * 3) % 1 < 0.34 ? C('#927a52') : null) });
      iso.box(-1.1, -1.1, 6.75, 2.2, 2.2, 0.6, { top: C('#8a5a7a'), left: C('#6f4562'), right: C('#5a374f') });
      const [bx, by] = iso.p(0.9, -1.1, 6.9); // a dangling toy mouse
      for (let i = 0; i < 4; i++) P.set(bx, by + i, C('#efe6d6'));
      P.set(bx - 1, by + 4, C('#9aa0a6')); P.set(bx, by + 4, C('#9aa0a6')); P.set(bx, by + 5, C('#9aa0a6'));
    } else {
      const u = k * s, R = 2.2;
      const rx = 2 * Math.SQRT2 * u * R, ry = Math.SQRT2 * u * R, rim = Math.max(2, Math.round(u * 1.4));
      const inE = (x, y, cx, cy, a, b) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 <= 1;
      for (let y = Math.floor(sy - ry - rim); y <= Math.ceil(sy + ry); y++)
        for (let x = Math.floor(sx - rx); x <= Math.ceil(sx + rx); x++) {
          const ang = Math.atan2((y - sy) * 2, x - sx);
          const plaid = (Math.floor((ang + 4) * 4) % 2) ? C('#7a3b3b') : C('#9b4a45');
          if (inE(x, y, sx, sy - rim * 0.4, rx * 0.66, ry * 0.62)) P.set(x, y, mix(C('#e8dcc4'), C('#cbbd9f'), Math.max(0, (y - sy + rim) / (ry * 2))));
          else if (inE(x, y, sx, sy - rim, rx, ry)) P.set(x, y, shade(plaid, 0.12));
          else if (inE(x, y, sx, sy, rx, ry) && y > sy - rim) P.set(x, y, shade(plaid, -0.25));
        }
    }
    return;
  }
  shadow(P, sx, sy, id === 'rope' ? 5 : id === 'bone' ? 4 : 2, s, 0);
  g.stamp(P, sx, sy, false, s, mix(C('#3a2c24'), INK, 0.4));
}
