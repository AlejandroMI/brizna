import * as T from "three";
import { attention, bell, identity, ease, randomStream, rig } from "./motion";
import { sculpt, gradient } from "./sculpt";

// Neck X/Y/Z, extent of the collar, tail root, frequency of head movements.
const profiles = {
  frog: [0, 0.357, 0.256, 0.374, null, 0.896],
  toad: [0, 0.322, 0.292, 0.307, null, 0.667],
  turtle: [0, 0.037, 0.507, 0.249, null, 0.497],
  gecko: [0.427, 0.267, 0.339, 0.426, -0.39, 1.053],
  lizard: [0.46, 0.209, 0.547, 0.28, -0.401, 1.104],
  iguana: [-0.128, 0.201, 0.483, 0.255, -0.42, 0.733],
  croc: [0.032, 0.15, 0.37, 0.242, -0.241, 0.569],
  axolotl: [-0.173, 0.117, 0.423, 0.389, -0.37, 0.706],
  newt: [0, 0.124, 0.461, 0.241, -0.342, 0.897],
  salamander: [0, 0.084, 0.44, 0.227, -0.336, 0.845],
};
const irises = {
  turtle: [0.865, 0.397, 0.022, 0.86, 0xb3a341],
  gecko: [0.778, 0.576, 0.068, 0.961, 0x927243],
  lizard: [0.883, 0.371, 0.032, 0.891, 0xae9154],
  iguana: [0.729, 0.374, 0.026, 0.964, 0xc3781f],
  croc: [0.609, 0.274, 0.021, 0.884, 0x9b7c37],
  axolotl: [0.204, 0.157, 0.028, 1, 0x39211b, -0.177],
  newt: [0.144, 0.235, 0.034, 1, 0x5f351a],
  salamander: [0.771, 0.175, 0.028, 0.97, 0x442619],
};
function fronds(source, spec) {
  const s = sculpt(),
    rand = randomStream(392);
  const pink = gradient(0x9c233a, 0xee4463, 0xf65987, 0xff9cb6);
  const cx = -0.176;
  const branches = [
    [
      [0.293, 0.218, 0.526],
      [0.342, 0.297, 0.511],
      [0.37, 0.386, 0.503],
      [0.384, 0.462, 0.488],
    ],
    [
      [0.344, 0.181, 0.553],
      [0.414, 0.198, 0.545],
      [0.488, 0.241, 0.518],
      [0.542, 0.283, 0.491],
    ],
    [
      [0.342, 0.083, 0.578],
      [0.413, 0.094, 0.556],
      [0.495, 0.108, 0.532],
      [0.538, 0.137, 0.516],
    ],
    [
      [0.331, -0.012, 0.616],
      [0.396, -0.038, 0.612],
      [0.454, -0.053, 0.578],
      [0.495, -0.043, 0.568],
    ],
  ];
  for (const side of [-1, 1])
    for (let b = 0; b < branches.length; b++) {
      const chain = branches[b].map(
        ([x, y, z]) => new T.Vector3(cx + side * x, y, z),
      );
      const stem = new T.CatmullRomCurve3(chain);
      for (let j = 0; j < 39; j++) {
        const u = (j + 0.75) / 40;
        const at = stem.getPoint(u),
          dir = stem.getTangent(u);
        for (const sign of [-1, 1]) {
          const h =
            (0.024 + 0.063 * Math.sin(u * Math.PI) ** 0.731) *
            (0.779 + 0.481 * rand()) *
            (b === 3 ? 0.713 : 1);
          const tip = new T.Vector3(
            -dir.y * side * sign,
            Math.abs(dir.x) * sign,
            -0.618 + rand() * 0.657,
          )
            .addScaledVector(dir, 0.472 + 0.674 * rand())
            .normalize();
          const mid = at.clone().addScaledVector(tip, h * 0.54);
          mid.z += 0.011;
          const end = at.clone().addScaledVector(tip, h);
          end.y += 0.007 * Math.sin(j + side * 2);
          const w = 0.002 + 0.0023 * rand(),
            tone = 0.196 * rand();
          s.tube(
            [at.toArray(), mid.toArray(), end.toArray()],
            [w, w * 0.716, 0.0001],
            (a, v) => pink(0.072 + v * 0.741 + tone),
            { steps: 4, sides: 4 },
          );
        }
      }
    }
  const m = s.mesh({ roughness: 0.474, side: T.DoubleSide });
  m.name = "GillFilaments";
  m.castShadow = false;
  spec.r.bind(m);
  source.add(m);
}

export function ectotherm(id) {
  const p = profiles[id];
  if (!p) return;
  const [cx, cy, cz, span, tail, tempo] = p;
  const anuran = id === "frog" || id === "toad",
    gills = id === "axolotl",
    turtle = id === "turtle",
    jaw = id === "croc";
  const rapid = id === "gecko" || id === "lizard";
  const head = [cx, cy, cz],
    larynx = [cx, cy - 0.153, cz + 0.173];
  const trunk = [cx * 0.43, -0.123, 0.133],
    tailRoot = [0, 0, tail || 0];
  const r = rig((x, y, z, joints, k) => {
    const side = Math.abs(x - cx);
    let neck =
      ease(cz - 0.11, cz + 0.154, z + 0.276 * (y - cy)) *
      ease(span + 0.19, span - 0.014, side);
    if (anuran) neck = ease(0.042, 0.536, z) * ease(0.061, 0.427, y);
    if (turtle) neck *= ease(-0.062, 0.129, y) * ease(0.234, 0.119, side);
    if (rapid) neck *= ease(-0.016, 0.226, y);
    if (gills) neck = ease(0.219, 0.526, z) * ease(-0.333, -0.035, y);
    let throat;
    if (gills)
      throat =
        ease(0.279, 0.499, side) *
        ease(0.324, 0.491, z) *
        ease(-0.224, 0.073, y);
    else if (jaw) throat = ease(0.356, 0.683, z) * ease(0.137, 0.063, y);
    else
      throat =
        ease(cz + 0.05, cz + 0.249, z) *
        ease(cy + 0.116, cy - 0.062, y) *
        ease(span + 0.086, span * 0.515, side) *
        ease(-0.438, -0.104, y);
    const wave = tail === null ? 0 : ease(tail, tail - 0.462, z);
    const chest = turtle
      ? 0
      : ease(0.574, 0.268, Math.abs(z)) *
        ease(span + 0.24, span, side) *
        ease(-0.395, -0.012, y);
    joints[k] = neck;
    joints[k + 1] = throat;
    joints[k + 2] = chest * (1 - neck);
    joints[k + 3] = wave;
  }, id);
  const glance = attention(id, tempo, rapid);
  const seed = (identity(id) % 127) * 0.017;
  const excursion = rapid
    ? 0.316
    : turtle
      ? 0.279
      : jaw
        ? 0.099
        : anuran
          ? 0.132
          : 0.189;
  const base = jaw ? [0.071, 0.029, 0.383] : gills ? head : larynx;
  function tick(time) {
    const t = time * tempo,
      w = t + seed;
    const look = glance(time);
    const breath =
      (Math.sin(w * 4.58 + 0.213 * Math.sin(w * 1.74)) + 0.94) * 0.5;
    const gulp =
      bell(w - 0.214, 4.387, 0.623) + 0.53 * bell(w - 1.071, 4.387, 0.509);
    const pulse = breath + 0.776 * gulp;
    const lean = rapid ? 0.138 : anuran ? 0.082 : 0.073;
    r.set(
      0,
      head,
      look.y * lean - 0.026 * breath,
      look.x * excursion,
      0.071 * look.z,
      0,
      0.011 * breath,
      turtle ? 0.047 * look.y : 0,
    );
    if (jaw) r.set(1, base, 0.073 * Math.sin(1.213 * w) + 0.044 * gulp);
    else if (gills)
      r.set(
        1,
        base,
        0.091 * Math.cos(w * 4.1),
        0.061 * Math.sin(w * 3),
        0.041 * Math.sin(w * 5.7),
        0,
        0.012 * Math.sin(4.1 * w),
        -0.037 * gulp,
        1 + 0.046 * breath,
        1 + 0.044 * breath,
        1,
      );
    else
      r.set(
        1,
        base,
        0,
        0,
        0,
        0,
        -(anuran ? 0.042 : 0.014) * pulse,
        (anuran ? 0.055 : 0.023) * pulse,
        1 + (anuran ? 0.127 : 0.052) * pulse,
        1 + 0.036 * pulse,
        1 + 0.034 * pulse,
      );
    r.set(
      2,
      trunk,
      0,
      0,
      0,
      0,
      0.011 * breath,
      0,
      1 + 0.031 * breath,
      1 + 0.012 * breath,
      1 + 0.013 * breath,
    );
    r.set(
      3,
      tailRoot,
      rapid ? 0.119 * Math.sin(w * 2.489) : 0,
      (rapid ? 0.29 : gills ? 0.41 : 0.192) *
        Math.sin(2.174 * w + 0.694 * Math.sin(w * 0.855)),
    );
  }
  return {
    r,
    tick,
    eyes: irises[id],
    lateral: !anuran && !gills && id !== "newt",
    frontLeft: id === "lizard" ? 0.611 : id === "gecko" ? 0.407 : null,
    farEye: id === "gecko" ? 0.576 : id === "lizard" ? 0.683 : null,
    slit: id === "gecko" || jaw ? 0.316 : 1,
    pupil: gills ? 0.838 : rapid ? 0.58 : 0.639,
    noBlink: gills || id === "newt" || id === "salamander",
    skin: true,
    extra: gills ? fronds : null,
  };
}
