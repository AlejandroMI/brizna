// Sample only the eroded DeepLab subject. Work in ratios to the brightest
// fur so that the same animal keeps its markings under indoor lighting.
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(x, hi));
const smooth = (x, a, b) => {
  const f = clamp((x - a) / (b - a));
  return f * f * (3 - 2 * f);
};
export function catLight(ps, grid) {
  const at = (q) => ps[Math.floor(ps.length * q)].v;
  const bright = at(0.94),
    low = at(0.09),
    span = bright - low;
  const ratio = (fn) => ps.filter(fn).length / ps.length;
  const neutral = ratio((p) => p.v > bright * 0.76 && p.saturation < 0.305);
  const warm = ratio(
    (p) =>
      p.v > bright * 0.32 &&
      p.saturation > 0.295 &&
      p.saturation < 0.56 &&
      p.r > p.g &&
      p.g > p.b,
  );
  // A pale wall, an orange patch or a gradual change in shade must not
  // make a dark tabby into a black-and-white cat.
  const boundary = ratio(({ x, y, v }) => {
    if (v < low + 0.56 * span) return false;
    const i = x + y * 64;
    return [i - 128, i + 128, x >= 2 ? i - 2 : -1, x < 62 ? i + 2 : -1].some(
      (k) => grid[k]?.v < low + span * 0.235,
    );
  });
  const piebald =
    bright > 64 &&
    low < bright * 0.3 &&
    span > 50 &&
    warm < 0.23 &&
    neutral > 0.092 &&
    boundary > 0.008 &&
    ratio((p) => p.v > bright * 0.52 && p.saturation > 0.37) < 0.075;
  if (piebald) {
    const cut = low + 0.475 * span;
    for (const p of ps) {
      p.pale = p.v >= cut && p.saturation < 0.365;
      p.black = p.v < low + 0.31 * span;
      p.warm = p.warm && p.saturation > 0.375;
    }
  }
  return {
    piebald,
    bright,
    low,
    brown:
      bright > 51 &&
      bright < 168 &&
      warm > 0.3 &&
      neutral < 0.176 &&
      span > bright * 0.45,
  };
}

// Look for the topology of a white blaze between two dark cheeks, with a
// dark forehead above and light chin below. Units are fractions of head
// width. Reject low support instead of projecting the full photo onto a face.
export function findBlaze(ps, light) {
  if (ps.filter((p) => p.pale).length < ps.length * 0.21) return;
  const { low, bright } = light;
  const luma = new Float32Array(4096).fill(-1);
  for (const p of ps)
    luma[p.y * 64 + p.x] = smooth(
      p.v,
      low + 0.2 * (bright - low),
      low + 0.68 * (bright - low),
    );
  const sample = (x, y) =>
    x < 0 || x > 63 || y < 0 || y > 63
      ? -1
      : luma[Math.round(y) * 64 + Math.round(x)];
  const marks = [
    [0, -0.24, 0],
    [-0.19, -0.22, 0],
    [0.19, -0.22, 0],
    [-0.28, -0.12, 0],
    [0.28, -0.12, 0],
    [-0.23, 0, 0],
    [0.23, 0, 0],
    [0, 0, 1],
    [0, 0.1, 1],
    [-0.085, 0.135, 1],
    [0.085, 0.135, 1],
    [-0.18, 0.21, 1],
    [0.18, 0.21, 1],
    [0, 0.24, 1],
    [-0.09, 0.29, 1],
    [0.09, 0.29, 1],
  ];
  let best = null,
    high = 0.81;
  for (const p of ps) {
    if (!p.pale) continue;
    for (const w of [10, 13, 16, 20, 25, 31, 38, 47, 56]) {
      if (
        sample(p.x, p.y - 0.23 * w) < 0 ||
        sample(p.x, p.y - 0.23 * w) > 0.48 ||
        sample(p.x, p.y + 0.2 * w) < 0.52
      )
        continue;
      for (const tilt of [0, 0.16, -0.16, 0.32, -0.32]) {
        const get = (u, v) =>
          sample(p.x + w * (u - v * tilt), p.y + w * (v + u * tilt));
        if (get(-0.23, -0.08) > 0.55 || get(0.23, -0.08) > 0.55) continue;
        let score = 0;
        for (const [x, y, t] of marks) {
          const f = get(x, y);
          if (f >= 0) score += t ? f : 1 - f;
        }
        // A real blaze widens towards the chin. Flat horizontal boundaries
        // such as a sock or a bib have no dark cheek at nose level.
        const left = get(-0.2, 0),
          right = get(0.2, 0);
        if (left < 0 || right < 0 || left > 0.5 || right > 0.5) continue;
        score =
          score / marks.length + (0.012 * w) / 56 - 0.023 * Math.abs(tilt);
        if (score > high) {
          high = score;
          best = { get, w, x: p.x, y: p.y };
        }
      }
    }
  }
  if (!best) return;
  const { get, w, x, y } = best;
  const reach = (s) => {
    let r = 0;
    while (r < 0.21 && get(s * r, 0.012) > 0.43) r += 0.02;
    return r;
  };
  const l = reach(-1),
    r = reach(1);
  let height = 0;
  while (height < 0.19 && get(0, -height) > 0.44) height += 0.025;
  // Measure the visible flank away from the head. In portraits the
  // unseen back gets a restrained saddle instead of a random patch map.
  const flank = ps.filter(
    (p) => Math.abs(p.x - x) > 0.59 * w && p.y > y - 0.21 * w,
  );
  const coverage =
    flank.length > Math.max(48, 0.085 * ps.length)
      ? flank.filter((p) => p.pale).length / flank.length
      : null;
  // The head often turns away from the torso. A dark patch beside
  // the chin belongs on the visible shoulder, not the sternum.
  const sides = [-1, 1].map((sign) =>
    [0.35, 0.48, 0.61, 0.74]
      .flatMap((v) => [0.33, 0.45, 0.57].map((u) => get(sign * u, v)))
      .filter((v) => v >= 0),
  );
  const shoulder = sides
    .filter((side) => side.length >= 6)
    .map((side) => 1 - side.reduce((a, b) => a + b) / side.length);
  const flankSize = shoulder.length
    ? 0.59 + 0.26 * Math.max(...shoulder)
    : standardBlaze.flankSize;
  return {
    width: clamp((l + r) * 0.49, 0.074, 0.125),
    drift: clamp((r - l) * 0.4, -0.038, 0.038),
    height: clamp(height + 0.037, 0.085, 0.155),
    coverage: coverage === null ? 0.65 : clamp(coverage, 0.08, 0.82),
    flankSize,
  };
}

export const standardBlaze = {
  width: 0.088,
  drift: 0,
  height: 0.096,
  coverage: 0.64,
  flankSize: 0.71,
};
// Legacy estimates included shadows under the chin. Retain the measured
// nose and body proportions while discarding that unreliable measurement.
export function currentBlaze(marks) {
  if (Number.isFinite(marks?.flankSize)) return marks;
  const { bib, ...rest } = marks || {};
  return { ...standardBlaze, ...rest };
}
export function blazePigment(zone, position, i, p, marks) {
  const {
    width,
    drift,
    height,
    coverage,
    flankSize = standardBlaze.flankSize,
  } = marks;
  if (zone === "ear" || zone === "tail") return 0;
  if (zone === "paw") return 1;
  if (zone === "head") {
    // Evaluate on the unposed head, before the neck rotation and animation.
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const d = Math.abs(x - drift);
    const ripple =
      0.007 * Math.sin(x * 42 + 12 * y) + 0.004 * Math.sin(91 * x - 45 * y);
    const bridge =
      width * (1 - smooth(y, 1.56, 1.58 + height)) +
      0.03 * smooth(1.59 - y, 0, 0.11);
    const nose =
      (1 - smooth(d + ripple, bridge - 0.016, bridge + 0.012)) *
      (1 - smooth(y, 1.58 + height - 0.022, 1.58 + height));
    const cheeks =
      1 -
      smooth(
        y + ripple + 0.046 * x,
        1.48 - 0.039 * smooth(d, 0.13, 0.24),
        1.52 - 0.039 * smooth(d, 0.13, 0.24),
      );
    return Math.max(nose, cheeks) * smooth(z, 0.25, 0.59);
  }
  const { x, y, z } = p;
  const f =
    0.023 * Math.sin(22 * x + 8 * y - 9 * z) +
    0.011 * Math.sin(31 * y + 17 * z) +
    0.007 * Math.cos(37 * z - 16 * x);
  const side = clamp(coverage, 0.08, 0.92);
  const sock = 1 - smooth(y + f, 0.13 + 0.88 * side, 0.22 + 0.88 * side);
  const legs = Math.max(
    sock,
    smooth(z, 0.02, 0.15) *
      smooth(side, 0.23, 0.55) *
      (1 - smooth(y + f, 0.93, 1.13)),
  );
  // z points forward. The white throat wraps into the two forelegs.
  // Keep the side spot anchored to the shoulder as the head turns.
  const cap = smooth(y + f, 1.25, 1.36) * (1 - smooth(z, 0.28, 0.46));
  const saddle =
    (1 -
      smooth(
        z + f,
        -0.03 + 0.65 * (0.72 - side),
        0.057 + 0.65 * (0.72 - side),
      )) *
    smooth(y + f, 0.055 + 0.24 * side, 0.13 + 0.26 * side);
  const spot =
    ((x - 0.215) / 0.216) ** 2 +
    ((y - 1.09) / 0.207) ** 2 +
    ((z - 0.067) / 0.263) ** 2 +
    f * 2.7;
  const radius = 0.215 + 0.92 * flankSize;
  const shoulder =
    (1 - smooth(spot, radius * radius - 0.14, radius * radius + 0.14)) *
    smooth(flankSize, 0, 0.19) *
    smooth(x, 0.073, 0.19);
  const lowerLeg = legs * (1 - smooth(y, 0.14, 0.26));
  const mantle = Math.max(cap, saddle, shoulder) * (1 - lowerLeg);
  const darkSide =
    (1 - legs) * (1 - smooth(side, 0.08, 0.43)) * (1 - smooth(z, 0.22, 0.38));
  return 1 - Math.max(mantle, darkSide);
}
