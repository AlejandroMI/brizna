import { attention, bell, identity, ease, rig } from "./motion";

// Head pivot Z/Y, end of feathering at the bill, lowest feathered point,
// tail base, tempo. A null tail base leaves a folded or resting tail still.
const birds = {
  bird: [0.499, 0.462, 0.773, -0.424, -0.327, 1.31],
  magpie: [0.591, 0.444, 0.793, -0.281, -0.384, 1.26],
  jay: [0.463, 0.419, 0.701, -0.368, -0.341, 1.24],
  eagle: [0.557, 0.496, 0.756, -0.435, -0.409, 0.69],
  owl: [0.352, 0.381, 0.597, -0.412, -0.364, 0.674],
  parrot: [0.401, 0.446, 0.769, -0.411, -0.353, 0.918],
  toucan: [-0.179, 0.471, 0.009, -0.491, -0.605, 1.098],
  pigeon: [0.487, 0.477, 0.757, -0.526, -0.472, 1.084],
  robin: [0.399, 0.462, 0.693, -0.346, -0.337, 1.572],
  crow: [0.368, 0.446, 0.612, -0.439, -0.393, 1.04],
  swan: [0.414, 0.535, 0.698, -0.884, null, 0.62],
  goose: [0.537, 0.461, 0.727, -0.409, -0.536, 0.807],
  duck: [0.416, 0.459, 0.591, -0.383, -0.428, 0.97],
  rooster: [0.555, 0.339, 0.701, -0.432, -0.276, 0.931],
  hen: [0.554, 0.367, 0.767, -0.503, -0.419, 1.02],
  vulture: [0.506, 0.448, 0.769, -0.574, -0.496, 0.68],
  peacock: [0.224, -0.287, 0.307, -0.62, null, 0.784],
  penguin: [0.081, 0.536, 0.251, -0.809, null, 0.805],
  ostrich: [0.566, 0.595, 0.572, -0.323, -0.497, 0.92],
  seagull: [0.436, 0.463, 0.613, -0.409, -0.538, 1.02],
  flamingo: [0.262, 0.652, 0.453, 0.009, -0.326, 0.714],
  heron: [0.279, 0.636, 0.392, -0.208, -0.392, 0.767],
  pelican: [0.224, 0.488, 0.396, -0.562, -0.604, 0.703],
  stork: [0.326, 0.611, 0.411, -0.187, -0.414, 0.708],
  hummer: [0.209, 0.329, 0.381, -0.243, -0.236, 1.267],
  swallow: [0.254, 0.176, 0.393, -0.319, -0.204, 1.157],
  kingfisher: [-0.016, 0.353, 0.296, -0.532, -0.706, 1.234],
  bat: [0.222, 0.063, 0.366, -0.229, -0.227, 1.088],
};
const dark = 0x39211b,
  amber = 0xb36a24,
  gold = 0xd19721;
const gaze = {
  bird: [0.732, 0.673, 0.044, 0.976, dark],
  magpie: [0.761, 0.775, 0.043, 0.94, 0x514037],
  jay: [0.567, 0.645, 0.044, 0.939, dark],
  eagle: [0.753, 0.782, 0.028, 0.893, gold],
  owl: [0.124, 0.633, 0.067, 0.972, gold],
  parrot: [0.689, 0.758, 0.029, 0.916, 0xdec99d],
  toucan: [-0.067, 0.719, 0.042, 0.958, 0x2d5195],
  pigeon: [0.704, 0.787, 0.038, 0.963, 0xcc4a15],
  robin: [0.606, 0.713, 0.046, 0.986, dark],
  crow: [0.574, 0.71, 0.036, 0.954, 0x43332a],
  swan: [0.668, 0.761, 0.029, 0.931, dark],
  goose: [0.656, 0.854, 0.024, 0.914, dark],
  duck: [0.544, 0.754, 0.026, 0.92, dark],
  rooster: [0.667, 0.653, 0.019, 0.96, amber],
  hen: [0.725, 0.707, 0.022, 0.909, amber],
  vulture: [0.804, 0.519, 0.024, 0.939, dark],
  peacock: [0.293, -0.127, 0.011, 0.926, dark],
  penguin: [0.185, 0.84, 0.019, 0.915, dark],
  ostrich: [0.539, 0.868, 0.025, 0.915, dark],
  seagull: [0.613, 0.76, 0.023, 0.928, gold],
  flamingo: [0.391, 0.886, 0.012, 0.97, gold],
  heron: [0.363, 0.877, 0.014, 0.991, gold],
  pelican: [0.32, 0.741, 0.017, 0.921, amber],
  stork: [0.372, 0.861, 0.015, 0.952, dark],
  hummer: [0.328, 0.529, 0.03, 0.934, dark],
  swallow: [0.412, 0.296, 0.019, 0.898, dark],
  kingfisher: [0.269, 0.752, 0.032, 0.936, dark],
  bat: [0.061, 0.132, 0.013, 0.82, dark],
};

export function bird(id) {
  const profile = birds[id];
  if (!profile) return;
  const [z0, y0, beak, floor, tail, tempo] = profile;
  const bat = id === "bat",
    hover = id === "hummer",
    flying = bat || hover || id === "swallow";
  const owl = id === "owl",
    peacock = id === "peacock",
    flightless = id === "penguin";
  const little = [
    "bird",
    "magpie",
    "jay",
    "robin",
    "kingfisher",
    "crow",
    "pigeon",
  ].includes(id);
  const long = [
    "swan",
    "flamingo",
    "heron",
    "stork",
    "ostrich",
    "goose",
    "pelican",
  ].includes(id);
  const fan = id === "rooster" || id === "hen";
  const head = [0, y0, z0],
    rump = [0, floor + 0.241, tail || 0],
    chest = [0, floor + 0.08, 0.035];
  const wingBase = bat ? 0.103 : hover ? 0.182 : 0.146;
  const span = bat ? 0.13 : hover ? 0.134 : 0.096;
  const hingeY = bat ? 0.083 : hover ? 0.243 : 0.148;
  const left = [-wingBase, hingeY, 0],
    right = [wingBase, hingeY, 0],
    origin = [0, 0, 0];
  const r = rig((x, y, z, weights, k) => {
    const side = Math.abs(x);
    let neck =
      ease(y0 - 0.065, y0 + 0.177, y) * ease(z0 - 0.316, z0 - 0.067, z);
    if (long) neck = ease(y0 - 0.177, y0 + 0.193, y);
    if (id === "pelican")
      neck = Math.max(neck, ease(0.389, 0.58, z) * ease(-0.136, 0.15, y));
    if (id === "toucan")
      neck = Math.max(neck, ease(0.448, 0.594, y) * ease(-0.28, 0.071, z));
    if (id === "vulture") neck = ease(0.386, 0.694, z) * ease(0.123, 0.36, y);
    if (id === "stork")
      neck = Math.max(neck, ease(0.348, 0.497, z) * ease(0.431, 0.521, y));
    if (id === "penguin") neck = ease(0.297, 0.698, y);
    if (peacock) neck = ease(-0.37, -0.225, y) * ease(0.073, 0.168, z);
    if (flying) {
      const wing =
        ease(wingBase - 0.028, wingBase + span, side) *
        ease(bat ? -0.243 : -0.135, bat ? -0.127 : 0.014, y);
      weights[k] =
        ease(z0 - 0.01, z0 + 0.087, z) *
        (1 - wing) *
        ease(y0 - 0.086, y0 + 0.071, y);
      weights[k + 1] = x < 0 ? wing : 0;
      weights[k + 2] = x >= 0 ? wing : 0;
      weights[k + 3] = 1;
      return;
    }
    let flick = tail === null ? 0 : ease(tail, tail - 0.362, z);
    if (fan) flick *= ease(-0.111, 0.131, y);
    if (id === "rooster")
      flick = Math.max(flick, ease(0.104, -0.219, z) * ease(0.038, 0.39, y));
    const sternum =
      ease(floor - 0.019, floor + 0.231, y) * (1 - neck) * (1 - flick);
    const pinion =
      ease(flightless ? 0.162 : 0.144, flightless ? 0.353 : 0.282, side) *
      ease(z0 + 0.014, z0 - 0.261, z) *
      ease(floor - 0.083, floor + 0.162, y);
    weights[k] = neck;
    weights[k + 1] = flick;
    weights[k + 2] = pinion * (1 - neck);
    weights[k + 3] = sternum;
  }, id);
  const glance = attention(id, tempo, !owl && id !== "eagle" && !long);
  const seed = (identity(id) % 586) * 0.013;
  const yaw = owl
    ? 0.736
    : long
      ? 0.31
      : flying
        ? 0.18
        : peacock
          ? 0.248
          : little
            ? 0.455
            : 0.326;
  function tick(time) {
    const t = time * tempo,
      w = t + seed;
    const look = glance(time);
    const breath =
      Math.sin(w * 3.48 + 0.165 * Math.cos(w * 2.39)) +
      0.222 * Math.sin(6.96 * w);
    const bob = bell(w, 4.27, 0.445) + 0.584 * bell(w - 0.389, 4.27, 0.38);
    const foraging = id === "pigeon" || fan || little;
    const peck = bob * (foraging ? 0.117 : long ? 0.034 : 0.061);
    const tilt = (owl ? 0.26 : little ? 0.197 : 0.107) * look.z;
    const pitch = 0.184 * look.y + peck + 0.008 * breath;
    const survey = yaw * look.x + 0.013 * Math.sin(w * 0.86);
    r.set(
      0,
      head,
      pitch,
      survey,
      tilt,
      0.007 * look.x,
      0.004 * breath - peck * 0.117,
      peck * (foraging ? 0.297 : 0.069),
    );
    if (flying) {
      const f =
        time * (bat ? 12.4 : hover ? 27.5 : 9.6) + 0.652 * Math.sin(3.21 * w);
      const soar = hover ? 1 : 0.13 + 0.865 * bell(w, 5.97, 4.442);
      const wingAngle =
        (bat ? -0.139 : hover ? -0.339 : -0.398) +
        soar *
          (bat ? 0.672 : hover ? 0.747 : 0.618) *
          Math.sin(f + 0.157 * Math.sin(f));
      const sweep =
        soar * (bat ? 0.198 : hover ? 0.319 : 0.154) * Math.cos(f + 0.13);
      const asym = 0.017 * Math.sin(2.31 * w);
      r.set(1, left, sweep * 0.44, -sweep, -wingAngle + asym);
      r.set(2, right, sweep * 0.44, sweep, wingAngle + asym);
      const float =
        0.043 * Math.sin(2.42 * w) +
        0.029 * Math.sin(3.761 * w) +
        0.009 * soar * Math.cos(f);
      r.set(
        3,
        origin,
        0.042 * Math.sin(2.474 * w),
        0.082 * look.x,
        0.072 * Math.sin(1.81 * w),
        0.029 * Math.sin(2.1 * w),
        float,
        0.014 * look.y,
      );
    } else {
      const ruffle =
        bell(w - 0.56, 5.297, 0.702) + 0.37 * bell(w - 1.09, 5.297, 0.357);
      const flick =
        0.152 * bell(w + 0.107, 3.966, 0.411) + 0.028 * Math.sin(3.666 * w);
      r.set(
        1,
        rump,
        flick * (fan ? 0.283 : 1),
        0.051 * Math.sin(w * 2.55),
        0.024 * look.z,
      );
      r.set(
        2,
        chest,
        ruffle * 0.041,
        0,
        0,
        0,
        0.015 * ruffle,
        0.011 * ruffle,
        1 + (flightless ? 0.225 : 0.086) * ruffle,
        1 + 0.013 * ruffle,
        1,
      );
      r.set(
        3,
        chest,
        0,
        0,
        0,
        0,
        0.002 * breath,
        0,
        1 + 0.021 * breath,
        1 + 0.014 * breath,
        1 + 0.011 * breath,
      );
    }
  }
  const length = bat
    ? 0.019
    : peacock
      ? 0
      : long
        ? 0.014
        : little
          ? 0.027
          : 0.023;
  function comb(q, d, neck) {
    const { x, y, z } = q,
      side = Math.abs(x);
    if (y < floor || z > beak || (flying && side > wingBase)) return 0;
    let h =
      length * ease(floor, floor + 0.164, y) * ease(beak, beak - 0.113, z);
    if (long || id === "vulture") h *= 1 - 0.934 * neck;
    if (tail !== null && z < tail) h *= ease(tail - 0.085, tail, z);
    const cheek = ease(y0 + 0.014, y0 + 0.24, y);
    d.set(1.481 * x, -0.658 + 0.936 * cheek, -0.838);
    const vane = ease(0.079, 0.222, side) * ease(z0 + 0.031, z0 - 0.312, z);
    h *= 1 - 0.72 * vane;
    h *= 1 - 0.849 * neck;
    return h;
  }
  return {
    r,
    tick,
    length,
    comb,
    count: bat ? 39000 : 55000,
    width: 0.000626,
    bird: !bat,
    beak,
    floor,
    eyes: gaze[id],
    lateral: !owl && !bat,
    pupil: owl ? 0.569 : gaze[id][4] === dark ? 0.71 : 0.489,
  };
}
