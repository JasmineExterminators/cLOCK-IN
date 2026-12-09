// How pets spend their time: wandering, zoomies, sitting, naps, and playing with their toys.
// petLife() returns something the room (or the yard) asks every frame: step(dt) moves everyone,
// entities() lists pets and toys with a paint function, in back-to-front order.
import { Iso } from './pixel.js';
import { ROOM, TOY_SPOTS, DOGS, drawSprite } from './room.js';
import { drawCritter, drawToy, drawZs } from './critters.js';
import { TOYS } from './data.js';

const YARD = { ox: 82, oy: 68, k: 1, z: 5, x0: 1.5, y0: 1.5, x1: 26, y1: 21 };
const ROOM_AREA = { ox: ROOM.ox, oy: ROOM.oy, k: ROOM.k, z: ROOM.z, x0: 2.5, y0: 2.5, x1: 26.5, y1: 20.5 };
// Floor that furniture takes up, padded so pets walk around it: [x0, y0, x1, y1].
const ROOM_BLOCKS = {
  desk: [[2, 0, 11, 5], [4.75, 3, 9.25, 7.5]], bookshelf: [[0, 2, 4, 10]], tv: [[13, 0, 22, 4]], espresso: [[23, 0, 28, 5]],
  lamp: [[20.5, 3.5, 23.5, 6.5]], plants: [[0, 16, 4.5, 20.5]], beanbag: [[2.5, 9.5, 8.5, 15.5]], couch: [[12, 12, 23, 18]],
};
const MOVABLE = new Set(['ball', 'yarn']);
const kindOf = (id) => (id === 'cat' ? 'cat' : id === 'bunny' ? 'bunny' : 'dog');
const WALK = { dog: 2.6, dachshund: 2.2, corgi: 2.5, poodle: 2.7, husky: 3, golden: 2.8, cat: 2, bunny: 2.6 };
const ZOOMY = { husky: 1.8, corgi: 1.6, golden: 1.3, poodle: 1.2, dog: 1.1, dachshund: 1, cat: 0.5, bunny: 1.1 };
const rand = (a, b) => a + Math.random() * (b - a);

function walkArea(where, { furniture = [], pets = [], toys = [], home = {} }) {
  const has = (id) => furniture.includes(id);
  if (where === 'room') {
    const blocks = Object.entries(ROOM_BLOCKS).filter(([id]) => has(id)).flatMap(([, b]) => b);
    if (pets.includes('fish') && !has('bookshelf')) blocks.push([23, 5, 28, 9]);
    if (toys.includes('post')) blocks.push([24.2, 18.2, 26.8, 20.8]);
    return { ...ROOM_AREA, blocks };
  }
  const mansion = home.art === 'mansion';
  const blocks = [[0, 0, 19.5, 16.5], [13.5, 16.5, 28, 24], [25, 20.5, 28, 24]]; // house, driveway and car, street lamp
  if (!mansion) blocks.push([21.5, 0, 28, 7.5]); // the tree out back
  if (mansion) blocks.push([0, 9.5, 3.5, 15], [22.5, 10.5, 28, 15.5], [1.5, 12.5, 13.5, 18.5], [0, 17, 11, 20]); // trees, pool, hedge
  if (home.river) blocks.push([0, 19.5, 13.5, 24]); // the water
  else blocks.push([0.5, 18.5, 5.5, 24]); // the front tree
  return { ...YARD, blocks };
}

/**
 * where: 'room' or 'yard'. pets, furniture, toys: ids. gearOf(id): what a pet is wearing right now.
 * prev: the last petLife for this scene, so pets keep their places when the scene is rebuilt.
 */
export function petLife(where, { pets = [], furniture = [], toys = [], home = {}, gearOf = () => ({}), prev = null } = {}) {
  const area = walkArea(where, { furniture, pets, toys, home });
  const room = where === 'room';
  const blocked = (x, y) => x < area.x0 || x > area.x1 || y < area.y0 || y > area.y1
    || area.blocks.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  const free = () => {
    for (let i = 0; i < 40; i++) {
      const x = rand(area.x0, area.x1), y = rand(area.y0, area.y1);
      if (!blocked(x, y)) return [x, y];
    }
    return null;
  };
  const near = (w, min, max) => {
    for (let i = 0; i < 30; i++) {
      const r = rand(min, max), a = rand(0, Math.PI * 2);
      const x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a) * r;
      if (!blocked(x, y) && !blocked((x + w.x) / 2, (y + w.y) / 2)) return [x, y];
    }
    return null;
  };
  const same = prev?.where === where;

  // toys: in the room only
  const oldToys = new Map((same ? prev.toyList : []).map((t) => [t.id, t]));
  const toyList = room ? toys.filter((id) => TOY_SPOTS[id]).map((id) => {
    const o = oldToys.get(id);
    const [x, y] = o && !blocked(o.x, o.y) ? [o.x, o.y] : TOY_SPOTS[id];
    return { id, x, y, vx: 0, vy: 0, spin: o?.spin || 0, wiggle: 0, busy: null, for: TOYS.find((t) => t.id === id)?.for };
  }) : [];

  // pets
  const oldPets = new Map((same ? prev.list : []).map((w) => [w.id, w]));
  const list = pets.filter((id) => id === 'cat' || id === 'bunny' || DOGS.includes(id)).map((id, i) => {
    const o = oldPets.get(id);
    const spot = o && !blocked(o.x, o.y) ? [o.x, o.y] : free();
    if (!spot) return null;
    return { id, kind: kindOf(id), x: spot[0], y: spot[1], state: 'idle', time: rand(0.5, 2) + i * 0.4, tx: null, ty: null,
      speed: WALK[id] || 2.5, flip: o ? o.flip : i % 2 === 0, walked: 0, t: rand(0, 10), seed: Math.random(), toy: null,
      chain: 0, pant: 0, vibe: false, lift: 0 };
  }).filter(Boolean);

  const faceTo = (w, x, y) => { const sdx = 2 * ((x - w.x) - (y - w.y)); if (Math.abs(sdx) > 0.05) w.flip = sdx > 0; };
  const setState = (w, state, time = 0) => { w.state = state; w.time = time; w.walked = 0; w.lift = 0; };
  const release = (w) => { if (w.toy) { w.toy.busy = null; w.toy.wiggle = 0; } w.toy = null; };
  const moveTo = (w, x, y, state, speed) => {
    w.tx = x; w.ty = y; w.speed = speed; setState(w, state);
    w.moveLeft = Math.hypot(x - w.x, y - w.y) / speed * 2 + 1.5; // give up if the way is blocked
  };

  // where to stand to play with a toy: a step away, on the side the pet comes from
  const besideToy = (w, toy, dist = 1.4) => {
    const a0 = Math.atan2(w.y - toy.y, w.x - toy.x);
    for (const da of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
      const x = toy.x + Math.cos(a0 + da) * dist, y = toy.y + Math.sin(a0 + da) * dist;
      if (!blocked(x, y)) return [x, y];
    }
    return null;
  };

  function decide(w) {
    release(w);
    w.playLeft = null;
    const base = WALK[w.id] || 2.5;
    const options = [];
    const add = (weight, fn) => options.push([weight, fn]);
    add(3, () => { const t = near(w, 3, 9); if (t) moveTo(w, ...t, 'walk', base); else setState(w, 'idle', 1); });
    add(1.5, () => { setState(w, 'idle', rand(1.5, 4)); w.vibe = Math.random() < 0.35; });
    add(w.kind === 'cat' ? 2.5 : w.kind === 'bunny' ? 0.6 : 1.3, () => setState(w, 'sit', rand(3, 7)));
    add(ZOOMY[w.id] || 1, () => { const t = near(w, 6, 14); if (t) { moveTo(w, ...t, 'run', base * 2.4); w.chain = Math.floor(rand(1, 4)); } else setState(w, 'idle', 1); });
    add(w.kind === 'cat' ? 1.2 : 0.5, () => setState(w, 'sleep', rand(8, 16)));
    for (const toy of toyList) {
      if (toy.busy) continue;
      if (toy.id === 'bed') { add(1.3, () => { toy.busy = w; w.toy = toy; moveTo(w, toy.x, toy.y + 0.01, 'goto', base); }); continue; }
      if (toy.for !== w.kind) continue;
      add(2.6, () => {
        const spot = MOVABLE.has(toy.id) ? [toy.x, toy.y] : besideToy(w, toy);
        if (!spot) { setState(w, 'idle', 1); return; }
        toy.busy = w; w.toy = toy;
        moveTo(w, ...spot, 'goto', base);
        w.playLeft = rand(6, 11);
      });
    }
    let r = Math.random() * options.reduce((a, [wt]) => a + wt, 0);
    for (const [wt, fn] of options) { if ((r -= wt) <= 0) { fn(); return; } }
    options[0][1]();
  }

  // the pet reached its toy: start playing
  function arrive(w) {
    const toy = w.toy;
    if (!toy) { setState(w, 'idle', rand(1, 3)); return; }
    faceTo(w, toy.x, toy.y);
    if (toy.id === 'bed') { w.x = toy.x; w.y = toy.y + 0.01; setState(w, 'bed', rand(10, 18)); return; }
    if (MOVABLE.has(toy.id)) { kick(w, toy); return; }
    if (toy.id === 'rope') setState(w, 'tug', rand(4, 7));
    else if (toy.id === 'bone') setState(w, 'chew', rand(6, 10));
    else if (toy.id === 'post') setState(w, 'scratch', rand(3, 6));
    else if (toy.id === 'carrot') setState(w, 'nibble', rand(4, 7));
    else setState(w, 'idle', 2);
  }

  // bat the ball (or yarn) away, then chase it
  function kick(w, toy) {
    const cat = w.kind === 'cat';
    let a = Math.atan2(toy.y - w.y, toy.x - w.x);
    if (!Number.isFinite(a) || (toy.x === w.x && toy.y === w.y)) a = rand(0, Math.PI * 2);
    a += rand(-0.8, 0.8);
    const v = cat ? rand(2.5, 4.5) : rand(5, 8.5);
    toy.vx = Math.cos(a) * v; toy.vy = Math.sin(a) * v;
    setState(w, 'pounce', cat ? 0.5 : 0.35);
  }

  function stepToys(dt) {
    for (const toy of toyList) {
      if (!MOVABLE.has(toy.id)) continue;
      const v = Math.hypot(toy.vx, toy.vy);
      if (v < 0.05) { toy.vx = toy.vy = 0; continue; }
      const nx = toy.x + toy.vx * dt, ny = toy.y + toy.vy * dt;
      if (blocked(nx, toy.y)) toy.vx *= -0.55; else toy.x = nx;
      if (blocked(toy.x, ny)) toy.vy *= -0.55; else toy.y = ny;
      toy.spin += v * dt * 2.5;
      const f = Math.exp(-1.7 * dt);
      toy.vx *= f; toy.vy *= f;
    }
  }

  function stepPet(w, dt) {
    w.t += dt;
    w.pant = Math.max(0, w.pant - dt);
    const moving = w.state === 'walk' || w.state === 'run' || w.state === 'goto' || w.state === 'chase';
    if (w.toy && w.playLeft != null && w.state !== 'goto') w.playLeft -= dt;
    if (w.state === 'chase') {
      if (!w.toy || w.playLeft <= 0) { release(w); setState(w, 'idle', rand(2, 4)); w.pant = 4; return; }
      w.tx = w.toy.x; w.ty = w.toy.y;
    }
    if (moving) {
      if (w.state !== 'chase' && (w.moveLeft -= dt) <= 0) { release(w); setState(w, 'idle', rand(1, 2)); return; }
      const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy);
      const reach = w.state === 'chase' ? 1.1 : 0.08;
      if (d < reach) {
        if (w.state === 'walk') setState(w, 'idle', rand(0.8, 3));
        else if (w.state === 'run') {
          const t = w.chain-- > 0 ? near(w, 5, 12) : null;
          if (t) moveTo(w, t[0], t[1], 'run', w.speed); else { setState(w, 'idle', rand(2, 4)); w.pant = 4; }
        } else if (w.state === 'goto') arrive(w);
        else if (w.state === 'chase') {
          if (w.playLeft <= 0) { setState(w, 'idle', rand(2, 4)); w.pant = 4; release(w); }
          else if (Math.hypot(w.toy.vx, w.toy.vy) < 1.2) kick(w, w.toy);
        }
        return;
      }
      let go = Math.min(d, w.speed * dt);
      let ux = dx / d, uy = dy / d;
      let nx = w.x + ux * go, ny = w.y + uy * go;
      if (blocked(nx, ny)) { // try stepping around the obstacle
        let ok = false;
        for (const da of [0.8, -0.8, 1.5, -1.5]) {
          const c = Math.cos(da), s = Math.sin(da);
          const rx = ux * c - uy * s, ry = ux * s + uy * c;
          if (!blocked(w.x + rx * go, w.y + ry * go)) { ux = rx; uy = ry; nx = w.x + rx * go; ny = w.y + ry * go; ok = true; break; }
        }
        if (!ok) { release(w); setState(w, 'idle', rand(1, 2)); return; }
      }
      faceTo(w, w.x + ux, w.y + uy);
      w.x = nx; w.y = ny; w.walked += go;
      if (w.kind === 'bunny') w.lift = Math.round(3 * Math.abs(Math.sin((w.walked / 1.1) * Math.PI)));
      return;
    }
    // staying put
    w.time -= dt;
    if (w.state === 'pounce' && w.time <= 0) {
      if (w.playLeft <= 0) { release(w); setState(w, 'idle', rand(2, 3)); w.pant = 3; }
      else { w.speed = (WALK[w.id] || 2.5) * (w.kind === 'cat' ? 1.8 : 2.3); setState(w, 'chase'); }
      return;
    }
    if (w.state === 'tug' && w.toy) w.toy.wiggle = w.t * 14;
    if (w.time <= 0) {
      if (w.state === 'tug' || w.state === 'scratch') w.pant = 2;
      decide(w);
    }
  }

  function step(dt) {
    stepToys(dt);
    for (const w of list) stepPet(w, dt);
  }

  /* ---------- drawing ---------- */

  const POSE = {
    walk: 'walk', goto: 'walk', run: 'run', chase: 'run', pounce: 'bow', sit: 'sit', sleep: 'lie', bed: 'lie',
    tug: 'bow', chew: 'lie', scratch: 'scratch', nibble: 'stand', idle: 'stand',
  };
  function look(w) {
    const t = w.t;
    if (w.state === 'chew') return Math.sin(t * 9) > 0 ? -1 : 0;
    if (w.state === 'nibble') return Math.sin(t * 12) > 0 ? -1 : 0;
    if (w.state === 'sit' && w.kind === 'cat') return Math.sin(t * 3 + w.seed * 6) > 0.3 ? -1 : 0; // grooming
    if (w.state === 'idle' && w.vibe) return Math.sin(t * 8) > 0 ? 1 : 0; // bobbing along to something
    if (w.state === 'idle' || w.state === 'sit') return Math.sin(t * 1.6 + w.seed * 3) > 0.8 ? 1 : Math.sin(t * 1.1 + w.seed) < -0.85 ? -1 : 0;
    if (w.state === 'walk') return Math.sin(t * 0.9 + w.seed * 5) > 0.7 ? -1 : 0; // sniffing the floor
    return 0;
  }

  function paintPet(P, w) {
    const iso = new Iso(P, area.ox, area.oy, area.k);
    const [fx, fy] = iso.p(w.x, w.y, area.z);
    const sx = Math.round(fx), sy = Math.round(fy);
    const sleeping = w.state === 'sleep' || w.state === 'bed';
    if (!room) { // the yard: small sprites with a bob
      const moving = POSE[w.state] === 'walk' || POSE[w.state] === 'run';
      const lift = w.kind === 'bunny' ? Math.min(2, w.lift) : moving ? Math.floor(w.walked * (w.state === 'run' || w.state === 'chase' ? 4 : 2.5)) % 2 : 0;
      drawSprite(P, w.id, sx, sy, w.flip, 1, { lift });
      if (sleeping) drawZs(P, sx + (w.flip ? 2 : -2), sy - 8, w.t);
      return;
    }
    let pose = POSE[w.state] || 'stand';
    if (w.kind === 'bunny' && (pose === 'walk' || pose === 'run')) pose = 'hop';
    if (w.kind === 'bunny' && (pose === 'sit' || pose === 'bow' || pose === 'scratch')) pose = 'stand';
    const run = w.state === 'run' || w.state === 'chase';
    const [hx, hy] = drawCritter(P, w.id, sx, sy, {
      flip: w.flip, pose, t: w.t, phase: w.walked * (run ? 2.2 : 2.8), look: look(w),
      shake: w.state === 'tug' ? Math.round(Math.sin(w.t * 14)) : 0,
      eyes: sleeping ? 'closed' : 'open', tongue: w.pant > 0 || run || w.state === 'tug',
      lift: w.state === 'bed' ? 2 : w.lift, gear: gearOf(w.id) || {},
      wagHz: w.state === 'tug' || w.state === 'pounce' || run ? 14 : w.pant > 0 ? 10 : undefined,
    });
    if (sleeping) drawZs(P, hx, hy, w.t);
  }

  function paintToy(P, toy) {
    const iso = new Iso(P, area.ox, area.oy, area.k);
    const [fx, fy] = iso.p(toy.x, toy.y, area.z);
    drawToy(P, toy.id, Math.round(fx), Math.round(fy), { k: area.k, spin: toy.spin, wiggle: toy.wiggle });
  }

  function entities() {
    return [
      ...toyList.map((toy) => ({ x: toy.x, y: toy.y - (toy.id === 'bed' ? 0.02 : 0), paint: (P) => paintToy(P, toy) })),
      ...list.map((w) => ({ x: w.x, y: w.y, paint: (P) => paintPet(P, w) })),
    ].sort((a, b) => a.x + a.y - (b.x + b.y));
  }

  return { where, list, toyList, step, entities, draw: (P) => entities().forEach((e) => e.paint(P)), count: list.length + toyList.length };
}
