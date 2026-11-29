/* Iris palettes: an exact 256-entry gradient picked from the shared
   snicker02 Iris library (base64 RGB×256 in color.iris), used in place of a
   cosine palette when color.pal is -1. The shaders sample it from a 256×1
   texture on unit 3; JS code samples it with palSample(). */
import { PALETTES } from "./state.js";

export const IRIS_PAL = -1;
export const PAL_UNIT = 3;

let cacheB64 = null, cacheP = null;

export function decodeIris(b64) {
  if (!b64) return null;
  try {
    const s = atob(b64);
    if (s.length !== 768) return null;
    const out = new Uint8Array(768);
    for (let i = 0; i < 768; i++) out[i] = s.charCodeAt(i);
    return out;
  } catch (e) { return null; }
}

export function encodeIris(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

/* The palette record in force: a PALETTES entry, or an Iris one carrying
   .lut plus background / line / set colours drawn from its dark end. */
export function activePalette(C) {
  if (C.pal !== IRIS_PAL) return PALETTES[C.pal] || PALETTES[0];
  if (cacheB64 === C.iris && cacheP) return cacheP;
  const lut = decodeIris(C.iris);
  if (!lut) return PALETTES[0];
  let lo = 0, loL = 1e9;
  for (let i = 0; i < 256; i++) {
    const L = lut[i * 3] * 0.2126 + lut[i * 3 + 1] * 0.7152 + lut[i * 3 + 2] * 0.0722;
    if (L < loL) { loL = L; lo = i; }
  }
  const dark = [0, 1, 2].map((k) => lut[lo * 3 + k] / 255);
  const tone = (s, add) => dark.map((x) => Math.min(1, x * s + add));
  cacheB64 = C.iris;
  cacheP = { ...PALETTES[0], name: C.irisName || "Iris", lut, bg: tone(0.06, 0.012), line: tone(0.1, 0.02), set: tone(0.08, 0.016) };
  return cacheP;
}

/* Colour at t, as the shaders compute it (fract-wrapped for Iris tables). */
export function palSample(P, t) {
  if (P.lut) {
    const x = (t - Math.floor(t)) * 255, i = Math.min(254, Math.floor(x)), f = x - i, L = P.lut;
    return [0, 1, 2].map((c) => (L[i * 3 + c] + (L[i * 3 + 3 + c] - L[i * 3 + c]) * f) / 255);
  }
  return [0, 1, 2].map((c) => Math.max(0, Math.min(1, P.a[c] + P.b[c] * Math.cos(2 * Math.PI * (P.c[c] * t + P.d[c])))));
}

const texs = new WeakMap();
/* Set the palette uniforms of the current program, binding the Iris table
   (or a 1×1 stand-in) on PAL_UNIT. */
export function setPalette(gl, u, P) {
  gl.uniform3fv(u("uPa"), P.a); gl.uniform3fv(u("uPb"), P.b);
  gl.uniform3fv(u("uPc"), P.c); gl.uniform3fv(u("uPd"), P.d);
  gl.uniform1f(u("uPalLut"), P.lut ? 1 : 0);
  gl.uniform1i(u("uPalTex"), PAL_UNIT);
  let T = texs.get(gl);
  if (!T) {
    const tex = gl.createTexture();
    T = { tex, lut: undefined };
    texs.set(gl, T);
  }
  gl.activeTexture(gl.TEXTURE0 + PAL_UNIT);
  gl.bindTexture(gl.TEXTURE_2D, T.tex);
  if (T.lut !== (P.lut || null)) {
    T.lut = P.lut || null;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (T.lut) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 256, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, T.lut);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  gl.activeTexture(gl.TEXTURE0);
}
