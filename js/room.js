// The inside of your place: a pixel-art room, drawn at double detail, that fills up with the furniture you buy.
// Pets and toys come from critters.js; how they move is in petlife.js. Also: lo-res pet sprites for the yard.
import { Pix, Iso, hex, shade, mix, hash } from './pixel.js';
import { PETS } from './data.js';
import { drawCritter, drawToy } from './critters.js';

const C = {
  wood: hex('#8a6a4c'), woodDark: hex('#6d5038'), woodLight: hex('#a5835f'),
  dark: hex('#2a2b2e'), metal: hex('#9aa0a6'), glass: hex('#6f8597'), glassDark: hex('#2b3441'),
  lit: hex('#f2b54a'), litHi: hex('#ffd68a'), screen: hex('#7fb4c4'), screenHi: hex('#c6e6ee'),
  moss: [hex('#55703c'), hex('#6d8b48'), hex('#86a557'), hex('#46602f')],
  pot: hex('#b9603f'), sky: hex('#1f2739'), skyLow: hex('#2c3448'), star: hex('#c8cbd6'), gold: hex('#e8b23a'),
  rug: hex('#9b3f35'), rugEdge: hex('#d9a441'), rugNavy: hex('#2f3e5c'), cream: hex('#efe6d6'),
  fabric: hex('#5d6f86'), cushion: hex('#71839a'), bean: hex('#c0503e'), water: hex('#5fa3b5'), shadow: hex('#000000'),
  frame: hex('#ece4d4'), curtain: hex('#b5654a'), night: hex('#0e1018'),
};

/* ---------- lo-res sprites (the yard outside and crew cards) ---------- */

const PALETTE = {
  o: '#d98c3f', d: '#a8652a', e: '#1c1d20', w: '#efe6d6', g: '#c9c1b3', b: '#8b5a3c', n: '#5e3a24', p: '#e6a0a0', f: '#f08a3c',
  k: '#141416', c: '#d9783a', y: '#dcae55', Y: '#b07f2f', s: '#8a919a', S: '#4c5259', r: '#9a4a2a', R: '#6a2f17',
};
const SPRITES = {
  cat: ['.o..o..', '.oooo..', '.eooe..', 'oooooo.', 'oddooo.', 'o.o.oo.'],
  dog: ['nn.......', 'nbbn.....', 'nebbbbbb.', '.bbbbbbbb', '.b.b..b.b', '.b.b..b.b'],
  bunny: ['.w.w.', '.p.p.', '.w.w.', 'wwww.', 'wewwg', '.wwwg'],
  // dog breeds, all facing left
  corgi: ['.c.c......', '.ccc......', 'kewcccccc.', '.wwccccccc', '..wwwwwww.', '..c.c..c.c'],
  golden: ['.yyy.......', 'kyeY.......', '.yyYyyyyyy.', '..yyyyyyyyY', '..yyyyyyyy.', '..y.y..y.y.', '..Y.Y..Y.Y.'],
  husky: ['.S.S.....S', '.sss.....S', 'kwesSSSSSS', '.wwsssssss', '..wwwwwww.', '..w.w..w.w', '..w.w..w.w'],
  dachshund: ['RR..........', 'RrrR........', 'kerrrrrrrrr.', '.rrrrrrrrrrR', '.r.r.....r.r'],
  poodle: ['.ww.......', 'wwww.....w', 'kwewg...ww', '..wwwwwww.', '..gwwwwwg.', '..w.....w.', '..w.....w.', '.ww....ww.'],
};
export const DOGS = PETS.filter((p) => p.dog).map((p) => p.id);
// Where dogs stand in the yard.
const YARD_DOG_SPOTS = [[12, 20], [4, 13], [22, 22], [17, 23], [3, 20], [26, 17]];
// lift: pixels off the ground (a hop or a step). dim: darken to match a dim room.
export function drawSprite(P, name, sx, sy, flip = false, k = 1, { lift = 0, dim = 0 } = {}) {
  const rows = SPRITES[name];
  const h = rows.length * k, w = rows[0].length * k;
  const left = sx - Math.floor(w / 2);
  const night = hex('#0e1018');
  // soft shadow, shrinking a little in the air
  for (let x = lift > 1 ? 0 : -1; x <= w - (lift > 1 ? 1 : 0); x++) for (let j = 1; j <= k; j++) P.set(left + x, sy + j, C.shadow, 0.25);
  rows.forEach((row, r) => {
    [...row].forEach((ch, i) => {
      if (ch === '.') return;
      const x = flip ? row.length - 1 - i : i;
      for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) {
        const px = left + x * k + dx, py = sy - h + 1 + r * k + dy - lift;
        P.set(px, py, hex(PALETTE[ch]));
        if (dim) P.set(px, py, night, dim);
      }
    });
  });
}


/* ---------- furniture pieces (x, y, z = back-left corner on the floor; drawn at the iso's scale) ---------- */

const PIECES = {
  desk(iso, x, y, z, light) {
    const leg = { top: C.woodDark, left: shade(C.woodDark, -0.1), right: shade(C.woodDark, -0.25) };
    iso.box(x + 0.1, y + 0.1, z, 0.5, 0.5, 3.5, leg);
    iso.box(x + 4.6, y + 0.2, z, 2.3, 2.6, 3.5, { top: C.woodDark, left: shade(C.wood, -0.05), right: shade(C.wood, -0.25),
      leftFn: (u, v, sx, sy, uf, vf) => (Math.abs(vf - 1.2) < 0.15 || Math.abs(vf - 2.35) < 0.15 ? shade(C.wood, -0.3)
        : Math.abs(uf - 1.15) < 0.3 && [0.6, 1.8, 2.9].some((h) => Math.abs(vf - h) < 0.2) ? C.metal : null) });
    iso.box(x + 0.1, y + 2.4, z, 0.5, 0.5, 3.5, leg);
    iso.box(x, y, z + 3.5, 7, 3, 0.5, { top: C.wood, left: shade(C.wood, -0.12), right: shade(C.wood, -0.3),
      topFn: (wx, wy) => (hash(Math.floor(wx * 3), Math.floor(wy * 2), 2) < 0.1 ? shade(C.wood, -0.06) : null) });
    for (const mx of [x + 0.8, x + 3.8]) {
      iso.box(mx + 1, y + 0.6, z + 4, 0.5, 0.5, 0.75, { top: C.dark });
      iso.box(mx, y + 0.5, z + 4.6, 2.6, 0.4, 2.1, { top: C.dark, left: C.dark, right: shade(C.dark, -0.2),
        leftFn: (u, v, sx, sy, uf, vf) => {
          if (uf < 0.2 || uf > 2.4 || vf < 0.2 || vf > 1.9) return null;
          if (light <= 0.5) return (uf - vf * 0.6 + 3) % 1.6 < 0.2 ? shade(C.glassDark, 0.12) : C.glassDark;
          const row = (vf - 0.2) * 2.5, line = Math.floor(row);
          const indent = 0.3 + (hash(line, mx * 7, 5) < 0.4 ? 0.3 : 0), len = 0.3 + hash(line, mx * 7, 3) * 1.6;
          if (row % 1 < 0.5 && uf > indent && uf < indent + len) return [C.screenHi, hex('#9ccf7a'), hex('#f2b54a')][Math.floor(hash(line, mx * 7, 7) * 3)];
          return hex('#1f3340');
        } });
    }
    iso.box(x + 2.2, y + 1.9, z + 4, 2.6, 0.8, 0.25, { top: hex('#cfd3d8'), left: hex('#9aa0a6'),
      topFn: (wx, wy) => ((Math.floor(wx * 4) + Math.floor(wy * 4)) % 2 ? hex('#b7bcc2') : null) });
    iso.box(x + 5.6, y + 1.8, z + 4, 0.6, 0.6, 0.8, { top: hex('#5a3a2a'), left: C.cream, right: hex('#cfc6b6') });
    // office chair
    const fab = hex('#3b4352');
    iso.box(x + 2.9, y + 3.9, z, 2.2, 2.2, 0.25, { top: shade(C.dark, 0.1) });
    iso.box(x + 3.75, y + 4.75, z + 0.25, 0.5, 0.5, 1.4, { top: C.metal, left: shade(C.metal, -0.2) });
    iso.box(x + 2.75, y + 3.75, z + 1.6, 2.5, 2.5, 0.7, { top: shade(fab, 0.15), left: fab, right: shade(fab, -0.2) });
    iso.box(x + 2.75, y + 6, z + 2.3, 2.5, 0.5, 3, { top: shade(fab, 0.15), left: shade(fab, 0.05), right: shade(fab, -0.2),
      leftFn: (u, v, sx, sy, uf, vf) => (Math.abs(vf - 1.6) < 0.2 ? shade(fab, -0.15) : null) });
  },
  bookshelf(iso, x, y, z) {
    const spines = [hex('#c0503e'), hex('#5d6f86'), hex('#d9a441'), hex('#7f9e8c'), hex('#efe6d6'), hex('#8b5a44'), hex('#4f7a6a')];
    iso.box(x, y, z, 2, 6, 12, {
      top: C.wood, left: C.woodDark, right: C.woodDark,
      rightFn: (u, v, sx, sy, uf, vf) => {
        if (uf < 0.3 || uf > 5.7) return C.wood;
        const shelf = Math.floor(vf / 3), sv = vf - shelf * 3;
        if (sv < 0.35 || vf > 11.6) return sv < 0.15 ? shade(C.woodLight, 0.12) : C.woodLight;
        const bi = Math.floor((uf - 0.3) / 0.45);
        const tall = 1.5 + hash(bi, shelf, 3) * 1;
        if (hash(bi, shelf, 11) < 0.1 || sv - 0.35 > tall) return shade(C.woodDark, -0.4);
        const col = spines[Math.floor(hash(bi, shelf, 5) * spines.length)];
        if (Math.abs(sv - 0.35 - tall * 0.78) < 0.12) return shade(col, 0.3);
        return ((uf - 0.3) / 0.45) % 1 < 0.25 ? shade(col, -0.22) : col;
      },
    });
  },
  plants(iso, x, y, z) {
    const P = iso.pix, k = iso.k;
    iso.box(x, y, z, 2, 2, 2.2, { top: hex('#4a3a2c'), left: C.pot, right: shade(C.pot, -0.2),
      leftFn: (u, v, sx, sy, uf, vf) => (vf > 1.7 ? shade(C.pot, 0.14) : null),
      rightFn: (u, v, sx, sy, uf, vf) => (vf > 1.7 ? shade(C.pot, -0.06) : null) });
    const [sx, sy] = iso.p(x + 1, y + 1, z + 2.2);
    // snake plant: tall striped leaves with yellow edges
    for (let i = 0; i < 5; i++) {
      const h = Math.round((8 + hash(i, 1, 3) * 6) * k);
      const bx = sx + Math.round((i - 2) * 1.6 * k);
      for (let j = 0; j < h; j++) {
        const xx = bx + Math.round((i - 2) * 0.12 * j);
        const w = j > h - 2 * k ? 1 : k;
        for (let q = 0; q < w; q++) P.set(xx + q, sy - j, q === 0 && w > 1 ? hex('#c9c46a') : j % (3 * k) < k ? hex('#5f8a45') : hex('#3e6b35'));
      }
    }
    // pothos spilling over the rim
    for (let i = 0; i < 9; i++) {
      const lx = sx + Math.round((i - 4) * 1.4 * k), ly = sy + Math.round((Math.abs(i - 4) * 0.4 + (i % 2)) * k) + (i > 6 ? (i - 6) * 2 * k : 0);
      const c = C.moss[i % 4];
      for (let a = 0; a < k + 1; a++) for (let b = 0; b < k; b++) P.set(lx + a, ly - b, a === 0 && b === 0 ? shade(c, 0.2) : c);
    }
  },
  lamp(iso, x, y, z, light) {
    const P = iso.pix, k = iso.k;
    const [sx, sy] = iso.p(x, y, z);
    const on = light > 0.5;
    const stem = hex('#3b3e44');
    for (let dx = -2 * k; dx <= 2 * k; dx++) for (let dy = -k; dy <= 0; dy++) if ((dx / (2 * k)) ** 2 + (dy / k) ** 2 <= 1) P.set(sx + dx, sy + dy, dy === -k ? shade(stem, 0.2) : stem);
    for (let i = 0; i < 16 * k; i++) for (let w = 0; w < Math.max(1, k - 1) + 1; w++) P.set(sx + w, sy - i, w === 0 ? shade(stem, 0.25) : stem);
    const top = sy - 16 * k - 3 * k;
    for (let r = 0; r < 4 * k; r++) {
      const half = Math.round(2 * k + r * 0.45);
      for (let dx = -half; dx <= half; dx++) {
        const edge = Math.abs(dx) / half;
        const c = on ? mix(r > 3 * k ? C.litHi : C.lit, hex('#c98d2a'), edge * 0.5) : mix(hex('#d8cdb8'), hex('#a89f8c'), edge * 0.6);
        P.set(sx + 1 + dx, top + r, c);
      }
    }
    if (on) for (let dy = -8 * k; dy <= 14 * k; dy++) for (let dx = -13 * k; dx <= 13 * k; dx++) {
      const d = Math.hypot(dx, dy * 1.3);
      if (d < 13 * k) P.set(sx + dx, top + 4 * k + dy, C.lit, 0.06 * (1 - d / (13 * k)));
    }
  },
  beanbag(iso, x, y, z) {
    const P = iso.pix, k = iso.k;
    const [sx, sy] = iso.p(x + 1.5, y + 1.5, z);
    const rx = 6 * k, ry = 4.2 * k, cy = sy - 3 * k;
    for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
      const nx = dx / rx, ny = dy / ry;
      const top = ny < 0 ? ny * 1.15 : ny;
      if (nx * nx + top * top > 1) continue;
      const lightk = -0.55 * nx - 0.8 * ny;
      let c = lightk > 0.55 ? shade(C.bean, 0.18) : lightk < -0.45 ? shade(C.bean, -0.28) : C.bean;
      if (Math.abs(ny + 0.15 - nx * nx * 0.4) < 0.06 && nx > -0.6 && nx < 0.5) c = shade(C.bean, -0.2); // the dent you sat in
      P.set(sx + dx, cy + dy, c);
    }
  },
  couch(iso, x, y, z) {
    const fab = C.fabric, cush = C.cushion, blanket = hex('#d9a441');
    for (const [lx, ly] of [[8.5, 0.2], [0.2, 3.5], [8.5, 3.5]]) iso.box(x + lx, y + ly, z, 0.3, 0.3, 0.5, { top: C.woodDark });
    iso.box(x, y, z + 0.5, 9, 4, 1.5, { top: cush, left: fab, right: shade(fab, -0.2) });
    for (let i = 0; i < 3; i++) iso.box(x + 1 + i * 2.34, y + 0.15, z + 2, 2.3, 2.85, 0.75, { top: shade(cush, 0.06), left: shade(cush, -0.08), right: shade(cush, -0.22) });
    const arm = { top: shade(cush, 0.1), left: shade(fab, 0.02), right: shade(fab, -0.15) };
    iso.box(x, y, z + 2, 1, 4, 2, arm);
    iso.box(x + 8, y, z + 2, 1, 4, 2, arm);
    iso.box(x, y + 3, z + 2, 9, 1, 3.5, { top: shade(cush, 0.1), left: shade(fab, 0.05), right: shade(fab, -0.15),
      leftFn: (u, v, sx, sy, uf, vf) => {
        if (uf > 5.6 && uf < 8.2 && vf > 0.6) { // a throw blanket over the back
          if (vf < 0.9) return Math.floor(uf * 4) % 2 ? shade(blanket, -0.25) : null;
          return (Math.floor(uf * 2) + Math.floor(vf * 2)) % 2 ? blanket : shade(blanket, -0.12);
        }
        if ([1.5, 4.5].some((b) => Math.abs(uf - b) < 0.2) && Math.abs(vf - 2.2) < 0.25) return shade(fab, -0.28);
        return vf > 3.1 ? shade(fab, 0.1) : null;
      } });
  },
  tvstand(iso, x, y, z, light) {
    iso.box(x + 6.4, y + 1.4, z, 0.3, 0.3, 0.6, { top: C.dark });
    iso.box(x + 0.3, y + 1.4, z, 0.3, 0.3, 0.6, { top: C.dark });
    iso.box(x, y, z + 0.6, 7, 2, 2.4, { top: C.woodDark, left: shade(C.woodDark, 0.06), right: shade(C.woodDark, -0.2),
      leftFn: (u, v, sx, sy, uf, vf) => (Math.abs(uf - 3.5) < 0.1 || uf < 0.12 || uf > 6.88 || vf < 0.15 ? shade(C.woodDark, -0.25)
        : (Math.abs(uf - 3.15) < 0.15 || Math.abs(uf - 3.85) < 0.15) && Math.abs(vf - 1.3) < 0.3 ? C.metal : null) });
    iso.box(x + 4.4, y + 0.5, z + 3, 2, 1, 0.4, { top: hex('#e8e8ea'), left: hex('#c9c9cc'), right: hex('#a9a9ad') });
    const [lx, ly] = iso.p(x + 6.2, y + 1.5, z + 3.2);
    iso.pix.set(lx, ly, light > 0.5 ? hex('#7fd0e0') : hex('#8a9096'));
    iso.box(x + 0.5, y + 0.5, z + 3, 0.9, 0.9, 1.8, { top: C.dark, left: shade(C.dark, 0.08),
      leftFn: (u, v, sx, sy, uf, vf) => (Math.hypot(uf - 0.45, (vf - 0.9) * 0.6) < 0.3 ? hex('#4a4d55') : null) });
  },
  espresso(iso, x, y, z, light, t = 0) {
    iso.box(x, y, z, 3, 3, 3, { top: C.wood, left: C.woodDark, right: shade(C.woodDark, -0.2),
      leftFn: (u, v, sx, sy, uf, vf) => (Math.abs(vf - 1.5) < 0.12 ? shade(C.woodDark, -0.25) : null) });
    iso.box(x + 0.3, y + 0.3, z + 3, 2.4, 2, 2.6, { top: hex('#cfd3d8'), left: C.metal, right: shade(C.metal, -0.25),
      leftFn: (u, v, sx, sy, uf, vf) => {
        if (vf < 0.4) return (Math.floor(uf * 4) % 2) ? hex('#5c6067') : hex('#7a7f86');
        if (uf > 0.6 && uf < 1.4 && vf > 1.1 && vf < 1.5) return C.dark;
        if (Math.hypot((uf - 1.9) * 2, vf - 1.9) < 0.35) return Math.hypot((uf - 1.9) * 2, vf - 1.9) < 0.22 ? C.cream : C.dark;
        return vf > 2.3 ? shade(C.metal, 0.12) : null;
      } });
    iso.box(x + 0.8, y + 2.35, z + 3.1, 0.5, 0.5, 0.45, { top: hex('#5a3a2a'), left: C.cream, right: hex('#cfc6b6') });
    if (light > 0.5) { // steam
      const [cx, cy] = iso.p(x + 1.05, y + 2.6, z + 3.6);
      for (let i = 0; i < 6; i++) iso.pix.set(cx + Math.round(Math.sin(t * 3 + i * 0.8)), cy - i - 1, C.cream, 0.35 - i * 0.05);
    }
  },
  fishtank(iso, x, y, z, light, t = 0) {
    iso.box(x, y, z, 3, 2, 0.3, { top: C.dark });
    const dir = Math.cos(t * 0.7) > 0 ? 1 : -1;
    const fx = 1.5 + Math.sin(t * 0.7) * 0.9, fy = 1.15 + Math.sin(t * 1.3) * 0.25;
    iso.box(x, y, z + 0.3, 3, 2, 2.4, { top: hex('#b9e1e8'), left: C.water, right: shade(C.water, -0.2),
      leftFn: (u, v, sx, sy, uf, vf) => {
        if (vf < 0.35) return hash(Math.floor(uf * 6), 1, 2) < 0.5 ? hex('#d8c9a8') : hex('#b8a888');
        if (vf > 2.05) return shade(C.water, 0.3);
        if (Math.abs(uf - fx) < 0.28 && Math.abs(vf - fy) < 0.2) return hex('#f08a3c');
        if (Math.abs(uf - fx + dir * 0.4) < 0.15 && Math.abs(vf - fy) < 0.3) return hex('#d0602a');
        if (Math.abs(uf - 0.5 - Math.sin(vf * 2 + t) * 0.08) < 0.12 && vf < 1.8) return hex('#4f8a3a');
        if (Math.hypot((uf - 2.5) * 2, vf - 0.35 - ((t * 0.8) % 1) * 1.7) < 0.12) return hex('#e6f4f6');
        return mix(shade(C.water, 0.12), C.water, (2 - vf) / 2);
      } });
    iso.box(x, y, z + 2.7, 3, 2, 0.25, { top: C.dark });
  },
};

// What each piece covers on the floor, [x0, y0, x1, y1], for depth (walking pets go behind or in front).
export const PIECE_BOXES = {
  desk: [[3, 1, 10, 4], [5.75, 3.75, 8.25, 6.5]], bookshelf: [[1, 3, 3, 9]], tvstand: [[14, 1, 21, 3]], espresso: [[24, 1, 27, 4]],
  fishtank: [[24, 6, 27, 8]], lamp: [[21.5, 4.5, 22.5, 5.5]], plants: [[1, 17, 3, 19]], beanbag: [[4, 11, 7, 14]], couch: [[13, 13, 22, 17]],
};

/* ---------- the room ---------- */

export const ROOM = { W: 240, H: 180, k: 2, a: 28, b: 22, z: 2 };
ROOM.ox = ROOM.W / 2 - (ROOM.a - ROOM.b) * ROOM.k;
ROOM.oy = 31 * ROOM.k;
// Where pets and toys sit when nothing's moving (reduced motion).
const STILL_PETS = { cat: [14, 11], bunny: [5, 18] };
const STILL_DOGS = [[20, 19], [9, 20], [25, 12], [12, 6], [24, 18], [6, 15]];
export const TOY_SPOTS = { ball: [18, 10], yarn: [8, 17.5], rope: [19.5, 20], bone: [6.5, 19.5], carrot: [11, 20], post: [25.5, 19.5], bed: [25, 15.2] };

function rugAt(rx, ry, floor) {
  if (rx < 0.35 || rx > 12.65) return Math.floor(ry * 4) % 2 ? C.cream : floor; // fringe
  const edge = Math.min(rx - 0.35, 12.65 - rx, ry, 10 - ry);
  if (edge < 0.25) return C.rugEdge;
  if (edge < 0.9) return Math.abs(edge - 0.6) < 0.12 ? C.rugEdge : C.rugNavy;
  const d = Math.abs(rx - 6.5) * 0.75 + Math.abs(ry - 5);
  if (d < 0.6) return C.rugNavy;
  if (d < 1.3) return C.cream;
  if (d < 2) return C.rugEdge;
  if (d < 2.25) return C.rugNavy;
  return ((rx + ry) % 2 < 0.16 || (rx - ry + 20) % 2 < 0.16) ? shade(C.rug, -0.22) : C.rug;
}

/** Draw the room. walkers (petlife.js) supplies pets and toys that move; t is seconds, for the fish and the TV. */
export function renderRoom(home, furniture = [], pets = [], { working = false, walkers = null, t = 0, toys = [], gear = {} } = {}) {
  const { W, H, k, a, b } = ROOM, WH = 22;
  const P = new Pix(W, H);
  const has = (id) => furniture.includes(id);
  const light = working ? 0.95 : 0.3;
  const bgTop = hex('#191c23'), bgBot = hex('#22262f');
  for (let y = 0; y < H; y++) { const c = mix(bgTop, bgBot, y / H); for (let x = 0; x < W; x++) P.set(x, y, c); }

  const iso = new Iso(P, ROOM.ox, ROOM.oy, k);
  const wall = mix(hex(home.color || '#d6d0c4'), hex('#e8e0d2'), 0.45);
  const floorA = hex('#9c7a57'), floorB = hex('#93714f'), seam = hex('#6f5236');
  const lampOn = has('lamp') && light > 0.5;

  // floor: staggered planks, the rug, moonlight from the window and the lamp's glow
  iso.box(0, 0, 0, a, b, 2, {
    top: floorA, left: shade(floorA, -0.3), right: shade(floorA, -0.45), rim: false,
    topFn: (wx, wy) => {
      const n = Math.floor(wy / 1.5);
      let c = n % 2 ? floorB : floorA;
      if (wy / 1.5 - n < 0.1 || (wx + n * 3.7) % 7 < 0.1) c = seam;
      else { const g = hash(Math.floor(wx * 3), n, 4); if (g < 0.12) c = shade(c, -0.07); else if (g > 0.94) c = shade(c, 0.06); }
      if (has('rug') && wx > 9 && wx < 22 && wy > 8 && wy < 18) c = rugAt(wx - 9, wy - 8, c);
      const mx = wx - wy * 0.45;
      if (wy < 6 && mx > 3.5 && mx < 9.5) c = mix(c, hex('#c9d6ee'), 0.08);
      if (lampOn) { const d = Math.hypot(wx - 22, wy - 5); if (d < 6) c = mix(c, C.lit, 0.14 * (1 - d / 6)); }
      return c;
    },
  });

  const now = new Date();
  const hourA = ((now.getHours() % 12) + now.getMinutes() / 60) / 12 * Math.PI * 2, minA = now.getMinutes() / 60 * Math.PI * 2;
  // back-right wall (runs along x): curtains and the window, a clock, the TV
  iso.box(0, 0, 2, a, 1, WH, {
    top: shade(wall, -0.2), left: wall, right: wall, rim: false,
    leftFn: (u, v, sx, sy, uf, vf) => {
      if (vf < 0.75) return vf > 0.55 ? shade(wall, -0.16) : shade(wall, -0.32);
      if (vf > 18.7 && vf < 19 && uf > 2.8 && uf < 11.2) return C.dark; // curtain rod
      if (vf > 8.2 && vf < 18.7 && ((uf > 3 && uf < 4.7) || (uf > 9.3 && uf < 11))) {
        const fold = Math.floor(uf * 4) % 3;
        return fold === 0 ? shade(C.curtain, -0.18) : fold === 1 ? C.curtain : shade(C.curtain, 0.1);
      }
      if (uf >= 4 && uf <= 10 && vf >= 8.4 && vf <= 18) {
        if (vf < 9) return vf < 8.7 ? shade(C.frame, -0.2) : C.frame; // sill
        if (uf < 4.4 || uf > 9.6 || vf < 9.4 || vf > 17.6 || Math.abs(uf - 7) < 0.2 || Math.abs(vf - 13.5) < 0.2) return C.frame;
        const mdx = (uf - 8.5) * 2 * k, mdy = (vf - 16.2) * k;
        if (Math.hypot(mdx, mdy) < 2.6) return Math.hypot(mdx + 1, mdy - 0.5) < 1 ? hex('#d6cfb5') : hex('#f1ead2');
        const col = Math.floor(uf * 4), bh = 9.4 + 0.6 + hash(col, 3, 1) * 2.6;
        if (vf < bh) return hash(col, Math.floor(vf * 2), 7) < 0.22 && (uf * 4) % 1 > 0.4 ? mix(C.skyLow, C.lit, 0.55) : hex('#232838');
        if (hash(Math.floor(uf * 8), Math.floor(vf * 4), 9) < 0.03) return C.star;
        return mix(C.skyLow, C.sky, (vf - 9.4) / 8.2);
      }
      // wall clock with the real time
      const cdx = (uf - 12.4) * 2 * k, cdy = (vf - 15.5) * k;
      const cd = Math.hypot(cdx, cdy);
      if (cd < 4.6) {
        if (cd > 3.6) return C.dark;
        const ang = Math.atan2(cdx, cdy);
        const onHand = (a0, len) => { const da = Math.abs(((ang - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI); return da < 0.35 && cd < len; };
        if (cd < 0.8 || onHand(minA, 3.2) || onHand(hourA, 2.2)) return C.dark;
        return C.cream;
      }
      if (has('tv') && uf >= 14 && uf <= 21 && vf >= 9 && vf <= 14) {
        if (uf < 14.25 || uf > 20.75 || vf < 9.25 || vf > 13.75) return C.dark;
        if (light <= 0.5) return (uf - vf + 30) % 3 < 0.4 ? shade(C.glassDark, 0.12) : C.glassDark;
        // a little platformer on the screen
        const hero = 15 + ((t * 1.3) % 5);
        const jump = Math.abs(Math.sin(t * 2.6)) * 0.9;
        if (Math.abs(uf - hero) < 0.22 && vf > 10.3 + jump && vf < 11.1 + jump) return vf > 10.8 + jump ? hex('#f2d14a') : hex('#d9533e');
        if (vf < 10.3) return (Math.floor(uf * 2) % 2) ? hex('#5fa35a') : hex('#4f8f4b');
        if (vf < 10.6 && (uf + Math.floor(t)) % 2.5 < 0.5) return hex('#8a5a3c');
        if (Math.hypot((uf - 19.5 + (t * 0.3) % 6) * 1.5, vf - 12.8) < 0.45) return C.cream;
        return mix(hex('#7fc0e0'), hex('#4f8fc8'), (vf - 9.25) / 4.5);
      }
      if (Math.abs(uf - 12.4) < 0.3 && vf > 2.6 && vf < 3.6) return Math.abs(vf - 3.1) < 0.15 ? shade(wall, -0.3) : C.cream; // outlet
      return vf > 20 ? shade(wall, 0.05) : hash(Math.floor(uf * 4), Math.floor(vf * 2), 11) < 0.04 ? shade(wall, -0.03) : null;
    },
  });
  // back-left wall (runs along y): the door, and the framed bridge print
  iso.box(0, 0, 2, 1, b, WH, {
    top: shade(wall, -0.2), right: shade(wall, -0.12), left: wall, rim: false,
    rightFn: (u, v, sx, sy, uf, vf) => {
      const w2 = shade(wall, -0.12);
      if (vf < 0.75) return vf > 0.55 ? shade(wall, -0.26) : shade(wall, -0.4);
      if (uf > 1.5 && uf < 5.5 && vf < 14.5) { // door
        const door = hex('#7a5a3e');
        if (uf < 1.8 || uf > 5.2 || vf > 14.2) return shade(C.frame, -0.15);
        if (Math.abs(uf - 2.4) < 0.2 && Math.abs(vf - 6.8) < 0.4) return C.gold;
        const panel = (uf > 2.6 && uf < 4.9) && ((vf > 1.5 && vf < 6) || (vf > 7.5 && vf < 13.4));
        return panel ? shade(door, 0.08) : door;
      }
      if (has('poster') && uf >= 9 && uf <= 15 && vf >= 10 && vf <= 16) {
        if (uf < 9.25 || uf > 14.75 || vf < 10.25 || vf > 15.75) return C.dark;
        if (uf < 9.7 || uf > 14.3 || vf < 10.7 || vf > 15.3) return C.cream;
        const pu = uf - 9.7, pv = vf - 10.7;
        if (pv < 1.3) return (Math.floor(pu * 6) + Math.floor(pv * 4)) % 5 === 0 ? hex('#3d6478') : hex('#2c4a5e');
        const arch = 2.2 + 1.5 * Math.sin((Math.PI * pu) / 4.6);
        if (Math.abs(pv - 2.1) < 0.16 || Math.abs(pv - arch) < 0.18) return C.gold;
        if (pv > 2.1 && pv < arch && (pu * 1.6) % 1 < 0.18) return C.gold;
        if ((pu < 0.6 || pu > 4) && pv < 4) return shade(C.gold, -0.15);
        return mix(hex('#3a4660'), hex('#6a7f9f'), pv / 4.6);
      }
      return vf > 20 ? shade(w2, 0.05) : null;
    },
  });

  // furniture, back to front, each with a soft shadow on the floor
  const placed = [];
  if (has('desk')) placed.push([3, 1, 'desk']);
  if (has('bookshelf')) placed.push([1, 3, 'bookshelf']);
  if (has('tv')) placed.push([14, 1, 'tvstand']);
  if (has('espresso')) placed.push([24, 1, 'espresso']);
  if (pets.includes('fish')) placed.push(has('bookshelf') ? [1, 5, 'fishtank', 12] : [24, 6, 'fishtank']);
  if (has('lamp')) placed.push([22, 5, 'lamp']);
  if (has('plants')) placed.push([1, 17, 'plants']);
  if (has('beanbag')) placed.push([4, 11, 'beanbag']);
  if (has('couch')) placed.push([13, 13, 'couch']);
  placed.sort((p, q) => p[0] + p[1] - (q[0] + q[1]));
  for (const [, , name, dz] of placed) if (!dz) for (const box of PIECE_BOXES[name] || []) floorShadow(P, iso, box);

  // Pets and toys go in among the furniture: each is drawn just before the first piece it's behind.
  const queue = walkers ? walkers.entities() : stillEntities(pets, toys, gear, t);
  const behind = (e, boxes) => boxes.some(([, , x1, y1]) => e.x < x1 && e.y < y1);
  for (const [x, y, name, dz = 0] of placed) {
    const boxes = name === 'fishtank' && dz ? [] : PIECE_BOXES[name] || [];
    for (let i = 0; i < queue.length;) {
      if (behind(queue[i], boxes)) queue.splice(i, 1)[0].paint(P);
      else i++;
    }
    PIECES[name](iso, x, y, 2 + dz, light, t);
  }
  queue.forEach((e) => e.paint(P));

  if (!working) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) P.set(x, y, C.night, 0.18);
  return P;
}

function floorShadow(P, iso, [x0, y0, x1, y1]) {
  const [ax] = iso.p(x0 - 0.3, y1 + 0.6, 2), [bx] = iso.p(x1 + 0.6, y0 - 0.3, 2);
  const [, ty] = iso.p(x0 - 0.3, y0 - 0.3, 2), [, by] = iso.p(x1 + 0.6, y1 + 0.6, 2);
  for (let sy = Math.floor(ty); sy <= by; sy++) for (let sx = Math.floor(ax); sx <= bx; sx++) {
    const [wx, wy] = iso.unproject(sx, sy, 2);
    if (wx > x0 - 0.3 && wx < x1 + 0.6 && wy > y0 - 0.3 && wy < y1 + 0.6) P.set(sx, sy, C.shadow, 0.13);
  }
}

// Pets and toys standing still, for when motion is turned off.
function stillEntities(pets, toys, gear, t) {
  const iso = (P) => new Iso(P, ROOM.ox, ROOM.oy, ROOM.k);
  const out = toys.filter((id) => TOY_SPOTS[id]).map((id) => {
    const [x, y] = TOY_SPOTS[id];
    return { x, y: y - 0.01, paint: (P) => { const [sx, sy] = iso(P).p(x, y, ROOM.z); drawToy(P, id, Math.round(sx), Math.round(sy), { k: ROOM.k }); } };
  });
  let d = 0;
  for (const id of pets) {
    if (id === 'fish') continue;
    const [x, y] = STILL_PETS[id] || STILL_DOGS[d++ % STILL_DOGS.length];
    out.push({ x, y, paint: (P) => { const [sx, sy] = iso(P).p(x, y, ROOM.z); drawCritter(P, id, Math.round(sx), Math.round(sy), { pose: id === 'cat' ? 'sit' : 'stand', flip: d % 2 === 0, t, gear: gear[id] || {} }); } });
  }
  return out.sort((p, q) => p.x + p.y - (q.x + q.y));
}

/** Pets out in the yard of the outside scene (same layout numbers as renderScene in art.js). */
export function drawYardPets(P, pets = []) {
  const a = 28, b = 24;
  const iso = new Iso(P, P.w / 2 - (a - b), P.h - (a + b) - 9);
  if (pets.includes('cat')) { const [sx, sy] = iso.p(24, 12, 5); drawSprite(P, 'cat', sx, sy, true); }
  if (pets.includes('bunny')) { const [sx, sy] = iso.p(8, 21, 5); drawSprite(P, 'bunny', sx, sy); }
  DOGS.filter((d) => pets.includes(d))
    .map((d, i) => [d, ...YARD_DOG_SPOTS[i % YARD_DOG_SPOTS.length], i])
    .sort((p, q) => p[1] + p[2] - (q[1] + q[2]))
    .forEach(([d, x, y, i]) => { const [sx, sy] = iso.p(x, y, 5); drawSprite(P, d, sx, sy, i % 2 === 1); });
  return P;
}

/** Shop tile: a small corner of a room with a piece of furniture, a pet, a toy, or a pet wearing an accessory. */
export function renderItemTile(kind, id, { pet = 'dog', t = 0.3 } = {}) {
  const k = 2, W = 116, H = 116;
  const P = new Pix(W, H);
  const a = 14, b = 12, WH = 14;
  const iso = new Iso(P, W / 2 - (a - b) * k, 23 * k, k);
  const wall = hex('#d8d0c2');
  iso.box(0, 0, 0, a, b, 2, { top: hex('#9c7a57'), left: hex('#6d553c'), right: hex('#5a4532'), rim: false,
    topFn: (wx, wy) => { const n = Math.floor(wy / 1.5); return wy / 1.5 - n < 0.1 || (wx + n * 3.7) % 7 < 0.1 ? hex('#6f5236') : n % 2 ? hex('#93714f') : null; } });
  const poster = kind === 'furniture' && id === 'poster', tv = kind === 'furniture' && id === 'tv';
  iso.box(0, 0, 2, a, 1, WH, { top: shade(wall, -0.2), left: wall, rim: false,
    leftFn: (u, v, sx, sy, uf, vf) => {
      if (vf < 0.6) return shade(wall, -0.3);
      if (tv && uf >= 3 && uf <= 10 && vf >= 6 && vf <= 11) {
        if (uf < 3.25 || uf > 9.75 || vf < 6.25 || vf > 10.75) return C.dark;
        if (vf < 7.3) return (Math.floor(uf * 2) % 2) ? hex('#5fa35a') : hex('#4f8f4b');
        if (Math.abs(uf - 5) < 0.22 && vf > 7.3 && vf < 8.1) return hex('#d9533e');
        return mix(hex('#7fc0e0'), hex('#4f8fc8'), (vf - 6.25) / 4.5);
      }
      if (poster && uf >= 4 && uf <= 9 && vf >= 5 && vf <= 11) {
        if (uf < 4.25 || uf > 8.75 || vf < 5.25 || vf > 10.75) return C.dark;
        if (uf < 4.6 || uf > 8.4 || vf < 5.6 || vf > 10.4) return C.cream;
        const pu = uf - 4.6, pv = vf - 5.6;
        if (pv < 1.2) return hex('#2c4a5e');
        const arch = 2 + 1.4 * Math.sin((Math.PI * pu) / 3.8);
        if (Math.abs(pv - 1.9) < 0.16 || Math.abs(pv - arch) < 0.18 || (pv > 1.9 && pv < arch && (pu * 1.6) % 1 < 0.18)) return C.gold;
        return mix(hex('#3a4660'), hex('#6a7f9f'), pv / 4.8);
      }
      return null;
    } });
  iso.box(0, 0, 2, 1, b, WH, { top: shade(wall, -0.2), right: shade(wall, -0.12), rim: false, rightFn: (u, v, sx, sy, uf, vf) => (vf < 0.6 ? shade(wall, -0.4) : null) });
  const at = {
    desk: [3, 1], bookshelf: [1, 3], plants: [5, 5], lamp: [7, 6], beanbag: [5, 5], couch: [2, 5], tv: [3, 1, 'tvstand'],
    espresso: [5, 3], rug: null, poster: null,
  };
  const spot = iso.p(7.5, 7.5, 2).map(Math.round);
  if (kind === 'furniture') {
    if (id === 'rug') {
      iso.box(1, 1.5, 2, 13, 10, 0, { top: C.rug, rim: false, topFn: (wx, wy) => rugAt(wx, wy, hex('#9c7a57')) });
    } else if (at[id]) {
      const [x, y, piece = id] = at[id];
      PIECES[piece](iso, x, y, 2, 0.9, t);
    }
  } else if (kind === 'pet') {
    if (id === 'fish') PIECES.fishtank(iso, 5, 4, 2, 0.9, t);
    else drawCritter(P, id, spot[0], spot[1] + 4, { s: 2, t, pose: id === 'cat' ? 'sit' : 'stand' });
  } else if (kind === 'toy') {
    const big = id === 'post' || id === 'bed';
    drawToy(P, id, spot[0], spot[1] + (big ? 6 : 2), { s: big ? 2 : 3, k, spin: 0.8, t });
  } else if (kind === 'gear') {
    drawCritter(P, pet, spot[0], spot[1] + 4, { s: 2, t, pose: pet === 'cat' ? 'sit' : 'stand', gear: { [GEAR_SLOT[id]]: id } });
  }
  return P;
}
const GEAR_SLOT = { collar: 'neck', bandana: 'neck', bowtie: 'neck', bow: 'head', hat: 'head', crown: 'head', shades: 'face' };
