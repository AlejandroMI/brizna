import { bell, ease, attention, identity, rig } from "./motion";

// Dimensions in the native coordinate system of each Mint model (+Z nose).
// Neck pivot Z/Y, floor of head mask, top of ear root, tail attachment Z,
// chest floor, mean strand length, tempo, type of posture. A missing tail
// anchor deliberately locks a tucked, resting or visually ambiguous tail.
const profiles = {
  tiger: [0.5, 0.345, 0.015, 0.52, -0.582, -0.265, 0.028, 0.81],
  leopard: [0.616, 0.318, -0.11, 0.484, -0.937, -0.188, 0.023, 0.82],
  cheetah: [0.482, 0.553, 0.286, 0.735, -0.536, -0.13, 0.021, 0.95],
  zebra: [0.493, 0.481, 0.229, 0.695, -0.766, -0.316, 0.013, 0.76],
  lion: [0.397, 0.382, -0.026, 0.662, -0.553, -0.331, 0.026, 0.77],
  wolf: [0.409, 0.255, -0.026, 0.418, -0.382, -0.282, 0.065, 1.04],
  bear: [0.455, 0.293, -0.118, 0.46, null, -0.351, 0.072, 0.67],
  lynx: [0.385, 0.37, -0.093, 0.568, null, -0.425, 0.063, 1.02],
  horse: [0.455, 0.462, 0.232, 0.687, -0.727, -0.27, 0.015, 0.75],
  cow: [0.41, 0.379, 0.079, 0.586, -0.752, -0.328, 0.017, 0.68],
  dog: [0.379, 0.471, 0.173, 0.539, -0.631, -0.405, 0.063, 1.16],
  fox: [0.374, 0.294, 0.033, 0.465, -0.448, -0.32, 0.052, 1.21],
  panda: [0.122, 0.286, -0.007, 0.591, null, -0.486, 0.074, 0.72, "sit"],
  redpanda: [0.274, 0.174, -0.185, 0.454, null, -0.502, 0.076, 0.95],
  rabbit: [0.388, 0.209, -0.059, 0.426, null, -0.419, 0.066, 1.56, "sit"],
  squirrel: [0.355, 0.109, -0.145, 0.289, -0.215, -0.569, 0.054, 1.63],
  marmot: [0.262, 0.543, 0.251, 0.716, null, -0.589, 0.065, 1.11, "sit"],
  hare: [0.315, 0.175, -0.073, 0.404, null, -0.462, 0.061, 1.45, "sit"],
  koala: [0.106, 0.252, -0.065, 0.53, null, -0.581, 0.091, 0.82, "sit"],
  hedgehog: [0.47, -0.08, -0.425, 0.025, null, -0.419, 0.045, 1.42],
  sloth: [0.393, -0.447, -0.905, null, null, -0.815, 0.123, 0.38, "hang"],
  gorilla: [0.278, 0.459, 0.157, 0.63, null, -0.44, 0.062, 0.77, "ape"],
  chimp: [0.21, 0.409, 0.166, 0.583, null, -0.445, 0.061, 0.89, "ape"],
  monkey: [0.36, 0.448, 0.17, 0.612, -0.475, -0.487, 0.073, 1.23, "ape"],
  llama: [0.371, 0.556, 0.35, 0.725, null, -0.391, 0.079, 0.88, "tall"],
  camel: [0.441, 0.489, 0.342, 0.681, -0.832, -0.177, 0.039, 0.71],
  boar: [0.47, 0.166, -0.207, 0.364, -0.748, -0.32, 0.047, 0.97],
  badger: [0.417, 0.159, -0.071, 0.254, -0.52, -0.2, 0.051, 1.05],
  otter: [0.343, 0.297, 0.049, 0.424, -0.36, -0.4, 0.039, 1.15],
  beaver: [0.292, 0.47, 0.216, 0.675, -0.596, -0.472, 0.049, 0.97],
  weasel: [0.312, 0.603, 0.365, 0.775, null, -0.519, 0.044, 1.36, "sit"],
  elephant: [0.207, 0.35, 0.025, 0.423, null, -0.339, 0, 0.53, "elephant"],
  hippo: [0.251, 0.186, -0.288, 0.362, null, -0.413, 0, 0.66],
  pig: [0.314, 0.235, -0.127, 0.431, null, -0.47, 0, 1.06],
  sealion: [0.165, 0.378, 0.132, 0.608, null, -0.63, 0, 0.79, "sit"],
};
export function mammal(id) {
  const p = profiles[id];
  if (!p) return;
  const [z0, y0, floor, ear, tail, chest, length, pace, stance] = p;
  const upright = stance === "sit" || stance === "ape" || stance === "tall";
  const hung = stance === "hang";
  const trunk = stance === "elephant";
  const earsLong = id === "hare" || id === "rabbit";
  const ungulate = id === "zebra" || id === "horse" || id === "cow";
  const headPivot = [id === "leopard" ? -0.164 : 0, y0, z0],
    earPivot = [0, ear, z0 + 0.086],
    tailPivot = [0, 0, tail || 0],
    thorax = [0, chest + 0.27, 0.04];
  const r = rig((x, y, z, weights, j) => {
    const chin = ease(floor - 0.05, floor + 0.19, y);
    const horizontal = ease(z0 - 0.167, z0 + 0.157, z + 0.31 * (y - y0));
    let head = horizontal * chin;
    if (upright)
      head = Math.max(
        head,
        ease(floor + 0.005, y0 + 0.135, y) * ease(z0 - 0.37, z0 - 0.116, z),
      );
    if (earsLong)
      head = Math.max(head, ease(ear - 0.14, ear, y) * ease(0.071, 0.23, z));
    if (hung) head = ease(0.275, 0.624, z) * ease(-0.089, -0.358, y);
    if (trunk)
      head =
        horizontal * ease(0.026, 0.38, y) * ease(0.657, 0.304, Math.abs(x));
    if (id === "leopard") head = ease(0.558, 0.867, z) * ease(-0.192, 0.174, y);
    if (id === "squirrel") head *= ease(0.04, 0.31, z);
    let swish = tail === null ? 0 : ease(tail, tail - 0.29, z);
    if (id === "tiger")
      swish = ease(-0.575, -0.806, z) * ease(0.233, 0.117, Math.abs(x));
    if (id === "squirrel") swish *= ease(-0.56, 0.36, y);
    if (id === "wolf" || id === "fox")
      swish *=
        ease(0.148, 0.06, Math.abs(x)) + 0.3 * ease(0.14, 0.21, Math.abs(x));
    if (id === "monkey") swish = ease(-0.23, -0.53, z) * ease(-0.64, 0.35, y);
    if (id === "dog") swish *= ease(-0.044, 0.099, y);
    if (trunk)
      swish =
        ease(0.416, 0.561, z) *
        ease(0.174, -0.302, y) *
        ease(0.139, 0.063, Math.abs(x));
    let flick =
      ear === null
        ? 0
        : ease(ear - 0.036, ear + (earsLong ? 0.347 : 0.14), y) * head;
    if (id === "tiger")
      flick *= ease(0.091, 0.165, Math.abs(x)) * ease(0.817, 0.703, z);
    if (trunk)
      flick =
        ease(0.21, 0.658, Math.abs(x)) *
        ease(0.161, 0.448, y) *
        ease(-0.043, 0.219, z);
    const ribs =
      ease(chest, chest + 0.27, y) *
      ease(1, 0.386, Math.abs(z)) *
      ease(y0 + 0.1, y0 - 0.23, y);
    weights[j] = head;
    weights[j + 1] = swish;
    weights[j + 2] = flick;
    weights[j + 3] = ribs * (1 - head) * (1 - swish);
  }, id);
  const glance = attention(id, pace, pace > 1.3);
  const seed = (identity(id) % 997) * 0.017;
  const breathing = id === "dog" ? 3.19 : 2.22;
  const speed = id === "dog" ? 7.3 : trunk ? 1.09 : 1.75;
  const wag =
    id === "beaver"
      ? 0.086
      : id === "dog"
        ? 0.626
        : id === "monkey"
          ? 0.178
          : id === "squirrel"
            ? 0.125
            : ungulate
              ? 0.123
              : trunk
                ? 0.171
                : 0.256;
  const yaw = trunk ? 0.066 : hung ? 0.099 : upright ? 0.242 : 0.203;
  const earTurn = earsLong ? 0.297 : trunk ? 0.097 : 0.154;
  function tick(time) {
    const t = time * pace,
      w = t + seed;
    const look = glance(time);
    const pulse =
      bell(w, 4.496, 0.29) +
      0.5 * bell(w - 0.366, 4.496, 0.217) +
      0.41 * bell(w + 0.621, 7.166, 0.35);
    const breath =
      Math.sin(breathing * w + 0.16 * Math.sin(w * 1.89)) +
      0.17 * Math.sin(2 * breathing * w + 0.35);
    const drift = 0.016 * Math.sin(0.715 * w);
    const survey = look.x * yaw + drift;
    r.set(
      0,
      headPivot,
      look.y * 0.124 + 0.017 * breath,
      survey,
      look.z * 0.071 + drift * 0.51,
      0,
      0.008 * breath,
      0,
    );
    const swish =
      wag *
      (0.29 +
        0.59 * bell(w + 0.72, 4.16, 2.528) +
        0.28 * bell(w - 1.42, 8.75, 3.719));
    const phase = w * speed + 0.615 * Math.sin(0.7 * w);
    if (trunk) {
      const reach = bell(w, 8.48, 3.376);
      r.set(
        1,
        [0, 0.15, 0.738],
        swish * Math.sin(phase) - 0.225 * reach,
        0.042 * Math.cos(phase * 0.82),
        swish * Math.cos(phase),
        0,
        0.055 * reach,
        0,
      );
    } else
      r.set(
        1,
        tailPivot,
        (ungulate ? 0.01 : 0.12) * Math.sin(phase * 0.514) * swish,
        Math.sin(phase) * swish,
        (ungulate ? 0.62 : 0) * Math.cos(phase) * swish,
      );
    r.set(
      2,
      earPivot,
      pulse * earTurn,
      earTurn * 0.69 * pulse * Math.cos(w * 2.6),
      -0.54 * pulse * earTurn,
    );
    r.set(
      3,
      thorax,
      0,
      0,
      0,
      0,
      0.005 * breath,
      0.002 * breath,
      1 + 0.022 * breath,
      1 + 0.01 * breath,
      1 + 0.009 * breath,
    );
  }
  return { r, tick, length, p, headPivot };
}
