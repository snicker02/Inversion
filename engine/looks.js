/* Changed copies (Evolve, More like this, the mutation grid) and brand-new
   pictures (Surprise me). Both work on a plain state and stay inside the
   ranges where each construction gives something to look at.
   MIT License, Copyright (c) 2026 Brad Stefanov (snicker02) */
import { DEFAULTS, clone, merge } from "./state.js";
import { apollonian } from "./math/inversive2d.js";
import { TETRA, valid3D } from "./math/sphere3d.js";

const TAU = Math.PI * 2, R = Math.random;
const rand = (a, b) => a + R() * (b - a), chance = (p) => R() < p, any = (a) => a[Math.floor(R() * a.length)], int = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), g = () => R() + R() + R() - 1.5;   /* roughly -1.5 .. 1.5, mostly small */

const okTri = (t) => { const A = apollonian(t); return !!A && A.circles.length >= 4 && A.circles.every((c) => c.r > 0.12 && c.r < 6); };

/* A copy of S changed by about k (0.1 a touch, 1 a lot) */
export function breed(S0, k) {
  const S = clone(S0), C = S.color;
  const nud = (o, key, lo, hi, size, p = 1) => { if (chance(p)) o[key] = +clamp(o[key] + g() * size * k, lo, hi).toFixed(5); };
  const turn = (o, key, size, p = 1) => { if (chance(p)) o[key] = (o[key] + g() * size * k + TAU) % TAU; };
  const step = (o, key, lo, hi, p) => { if (chance(p)) o[key] = clamp(o[key] + (chance(0.5) ? 1 : -1), lo, hi); };
  if (S.engine === "plane") {
    const p = S.plane;
    if (p.formula === "apollonian") for (let i = 0; i < 20; i++) { const t = p.tri.map((v) => ({ x: v.x + g() * 0.42 * k, y: v.y + g() * 0.42 * k })); if (okTri(t)) { p.tri = t; break; } }
    else if (p.formula === "ring") {
      step(p.ring, "n", 3, 9, 0.6 * k + 0.1); turn(p.ring, "rot", 0.8);
      if (p.ring.tight === 1 ? chance(0.35 * k) : chance(0.85)) p.ring.tight = +clamp(p.ring.tight + g() * 0.16 * k, 0.65, 1.25).toFixed(3); else if (chance(0.3)) p.ring.tight = 1;
    } else if (p.formula === "steiner") { step(p.steiner, "n", 3, 8, 0.6 * k + 0.1); nud(p.steiner, "ecc", 0, 0.82, 0.35); turn(p.steiner, "dir", 1.4); turn(p.steiner, "rot", 1.2); }
    else if (p.formula === "free") for (const c of p.free) { if (c.inside === false) continue; c.x += g() * 0.14 * k; c.y += g() * 0.14 * k; c.r = clamp(c.r * Math.exp(g() * 0.3 * k), 0.08, 1.2); }
    else if (p.formula === "schottky") { step(p.schottky, "pairs", 2, 6, 0.4 * k); nud(p.schottky, "tight", 0.7, 1, 0.12); nud(p.schottky, "twist", -Math.PI, Math.PI, 0.7); turn(p.schottky, "rot", 0.5, 0.5); }
    else if (p.formula === "sfree") { for (const c of p.sfree) { c.x += g() * 0.06 * k; c.y += g() * 0.06 * k; c.r = clamp(c.r * Math.exp(g() * 0.14 * k), 0.08, 0.45); } nud(p.schottky, "twist", -Math.PI, Math.PI, 0.7); }
    else if (p.formula === "maskit") p.maskit.mu = [+clamp(p.maskit.mu[0] + g() * 0.3 * k, -0.9, 0.9).toFixed(4), +clamp(p.maskit.mu[1] + g() * 0.07 * k, 1.8, 2.1).toFixed(4)];
    if (!/schottky|sfree|maskit/.test(p.formula)) {
      const q = p.shape;
      if (q.kind !== "circle") { nud(q, "exp", 0.7, 12, 2.2); step(q, "sides", 3, 10, 0.5 * k); nud(q, "aspect", 0.5, 2, 0.35, 0.5); turn(q, "ang", 0.7); }
      else if (!p.ginv.on && chance(0.22 * k)) { p.shape = { kind: any(["superellipse", "polygon"]), exp: +rand(1.2, 5).toFixed(2), aspect: 1, sides: int(4, 8), ang: any([0, Math.PI / 4]) }; }
      if (p.mir.on) step(p.mir, "k", 3, 12, 0.5 * k);
    }
    if (p.ginv.on) { nud(p.ginv, "x", -1.2, 1.2, 0.3); nud(p.ginv, "y", -1.2, 1.2, 0.3); nud(p.ginv, "r", 0.25, 1.3, 0.25); }
    else if (p.shape.kind === "circle" && !p.mir.on && chance(0.2 * k)) { const a = rand(0, TAU); p.ginv = { on: true, x: Math.cos(a) * rand(0.2, 0.7), y: Math.sin(a) * rand(0.2, 0.7), r: rand(0.35, 0.8) }; }
    nud(C, "lineW", 0.4, 2, 0.4, 0.4); if (chance(0.2 * k)) C.relief = chance(0.5) ? 0 : +rand(0.3, 0.7).toFixed(2);
  } else if (S.engine === "limit") {
    const L = S.limit;
    if (L.recipe === "maskit") L.mu = [+clamp(L.mu[0] + g() * 0.3 * k, -0.9, 0.9).toFixed(4), +clamp(L.mu[1] + g() * 0.07 * k, 1.9, 2.15).toFixed(4)];
    else if (L.recipe === "riley") L.c = [L.c[0] + g() * 0.3 * k, clamp(L.c[1] + g() * 0.3 * k, 0.7, 2.4)];
    else for (const t of ["ta", "tb"]) if (chance(0.85)) L[t] = [+clamp(L[t][0] + g() * (L[t][0] > 2.4 ? 0.5 : 0.12) * k, 1.84, 3.1).toFixed(4), +clamp(L[t][1] + g() * 0.12 * k, -0.35, 0.35).toFixed(4)];
  } else {
    const s = S.space, f = s.formula;
    if (f === "pk") {
      s.pk.csize = s.pk.csize.map((v) => +clamp(v + g() * 0.14 * k, 0.72, 1.2).toFixed(4)); nud(s.pk, "size", 0.8, 1.25, 0.14);
      if (chance(0.5 * k)) s.pk.c = s.pk.c.map((v) => +clamp(v + g() * 0.12 * k, -0.25, 0.25).toFixed(4));
    } else if (f === "lat") { nud(s.lat, "s", 1.08, 1.62, 0.22); nud(s.lat, "shape", 0, 1, 0.5, 0.6); nud(s.lat, "thick", 0, 0.05, 0.03, 0.4); }
    else if (f === "klein") { s.klein.mu = [+clamp(s.klein.mu[0] + g() * 0.3 * k, -0.6, 0.6).toFixed(4), +clamp(s.klein.mu[1] + g() * 0.05 * k, 1.88, 2.04).toFixed(4)]; if (chance(0.15 * k)) s.klein.wrapz = s.klein.wrapz ? 0 : +rand(0.6, 2).toFixed(2); }
    else {
      nud(s, "srad", 0.82, 1.1, 0.16);
      const t0 = s.tet || TETRA; for (let i = 0; i < 30; i++) { const t = t0.map((v) => v.map((x) => x + g() * 0.4 * k)); if (valid3D(t, s.srad)) { s.tet = t; break; } }
    }
    if (s.ginv.on) { nud(s.ginv, "x", -1, 1, 0.3); nud(s.ginv, "z", -1, 1, 0.3); nud(s.ginv, "r", 0.4, 1.8, 0.4); }
    if (chance(0.4)) { turn(s.light, "yaw", 1); nud(s.light, "pitch", 0.25, 1.35, 0.4); }
  }
  if (chance(0.85)) C.hue = (((C.hue + g() * 0.3 * k) % 1) + 1) % 1;
  nud(C, "cyc", 0.15, 1.8, 0.4, 0.5);
  if (chance(0.3 * k)) C.pal = int(0, 9);
  if (chance(0.22 * k)) C.cmode = colorBy(S);
  return S;
}
const colorBy = (S) => any(S.engine === "limit" ? [0, 2, 3, 5] : S.engine === "space" ? [0, 1, 1, 2, 4] : [0, 1, 1, 2, 2, 3, 4, 6]);

/* A new picture: a patch over the defaults, merged. Limit sets still need
   their camera fitted (main.js), plane views too. */
export function surprise() {
  const color = { pal: int(0, 10), hue: +R().toFixed(3), cyc: +rand(0.3, 1.1).toFixed(2), fill: 0.92, lineW: +rand(0.5, 1.2).toFixed(2), relief: chance(0.4) ? +rand(0.3, 0.7).toFixed(2) : 0 };
  let p;
  const x = R();
  if (x < 0.52) {
    const formula = any(["apollonian", "apollonian", "ring", "ring", "steiner", "steiner", "schottky", "schottky", "maskit", "free"]), plane = { formula, maxIter: 220 };
    if (formula === "apollonian") for (let i = 0; i < 40; i++) { const b = R() * TAU; plane.tri = [0, 1, 2].map((j) => { const a = b + j * TAU / 3 + g() * 0.5, r = rand(0.4, 1); return { x: Math.cos(a) * r, y: Math.sin(a) * r }; }); if (okTri(plane.tri)) break; }
    if (formula === "ring") plane.ring = { n: int(3, 9), tight: chance(0.65) ? 1 : +rand(0.8, 1.18).toFixed(3), rot: R() * TAU, outer: true };
    if (formula === "steiner") plane.steiner = { n: int(3, 8), ecc: +rand(0, 0.72).toFixed(3), dir: R() * TAU, rot: R() * TAU, tight: 1 };
    if (formula === "schottky") plane.schottky = { pairs: int(2, 5), tight: +rand(0.86, 1).toFixed(3), rot: R() * TAU, twist: +rand(-1.3, 1.3).toFixed(3) };
    if (formula === "maskit") plane.maskit = { mu: [+rand(-0.4, 0.4).toFixed(4), +rand(1.9, 2.02).toFixed(4)] };
    if (formula === "free") { const n = int(3, 5), off = R() * TAU, r = rand(0.75, 1) * Math.sin(Math.PI / n) * 0.62; plane.free = Array.from({ length: n }, (_, j) => ({ x: Math.cos(off + j * TAU / n) * 0.62, y: Math.sin(off + j * TAU / n) * 0.62, r, inside: true })); plane.free.push({ x: 0, y: 0, r: 0.62 + r, inside: false }); }
    if (/apollonian|ring|steiner/.test(formula)) {
      const q = R();
      if (q < 0.12) { plane.shape = { kind: any(["superellipse", "superellipse", "polygon"]), exp: +any([rand(1.3, 1.7), rand(2.4, 3.6)]).toFixed(2), aspect: 1, sides: int(4, 8), ang: any([0, Math.PI / 4, R() * Math.PI]) }; plane.gapFill = false; }
      else if (q < 0.3) { plane.mir = { on: true, k: int(3, 9), ang: R() * TAU, x: 0, y: 0 }; plane.gapFill = false; }
      else if (q < 0.55) { const a = R() * TAU, d = rand(0.2, 0.7); plane.ginv = { on: true, x: Math.cos(a) * d, y: Math.sin(a) * d, r: +rand(0.4, 0.8).toFixed(3) }; }
    }
    p = { engine: "plane", plane };
  } else if (x < 0.67) {
    const recipe = any(["grandma", "grandma", "grandma", "maskit", "jorgensen"]), near = () => [+rand(1.86, 2.05).toFixed(4), +rand(-0.14, 0.14).toFixed(4)];
    p = { engine: "limit", limit: { recipe, ta: near(), tb: chance(0.35) ? [+rand(2.6, 3).toFixed(3), 0] : near(), mu: [+rand(-0.4, 0.4).toFixed(4), +rand(1.93, 2.04).toFixed(4)] } };
    color.cyc = +rand(0.3, 0.9).toFixed(2); color.pal = any([0, 1, 3, 5, 6, 7, 8, 9]);
  } else {
    const formula = any(["apollo", "apollo", "pk", "pk", "lat", "lat", "klein"]), space = { formula, light: { yaw: R() * TAU, pitch: +rand(0.45, 1.2).toFixed(2) }, backdrop: chance(0.25) ? "sky" : "dark" };
    if (formula === "apollo") { space.srad = +rand(0.9, 1.06).toFixed(3); space.exposure = 0.9; for (let i = 0; i < 30; i++) { const t = TETRA.map((v) => v.map((c) => c + g() * 0.3)); if (valid3D(t, space.srad)) { space.tet = t; break; } } }
    if (formula === "pk") { space.pk = { csize: [0, 0, 0].map(() => +rand(0.82, 1.08).toFixed(4)), size: +rand(0.88, 1.15).toFixed(3) }; space.lamp = { on: true, at: "eye", power: 0.7 }; space.exposure = 1.3; }
    if (formula === "lat") space.lat = { s: +rand(1.14, 1.5).toFixed(3), shape: chance(0.5) ? 0 : +R().toFixed(2) };
    if (formula === "klein") { space.klein = { mu: [+rand(-0.3, 0.3).toFixed(4), +rand(1.91, 2.01).toFixed(4)] }; space.lamp = { on: true, at: "target", power: 0.8 }; space.light.pitch = 1.2; space.backdrop = "sky"; }
    color.pal = int(0, 9); p = { engine: "space", space };
  }
  p.color = color; const S = merge(DEFAULTS, p); S.color.cmode = colorBy(S);
  if (S.engine === "space") { const c = S.space.cams[S.space.formula]; if (S.space.formula !== "klein") { c.yaw = R() * TAU; c.pitch = +rand(0.1, 0.7).toFixed(3); } if (S.space.formula === "lat") { S.color.cmode = any([4, 4, 1, 2]); c.dist = +rand(1.1, 2).toFixed(2); } }
  return S;
}
