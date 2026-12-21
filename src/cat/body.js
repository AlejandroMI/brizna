import * as T from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const { abs, min, max, sin, cos, sqrt, PI } = Math,
  TAU = 2 * PI;
const color = (c) => new T.Color(c),
  V = T.Vector3;
const clamp = (t) => max(0, min(1, t));
function smooth(a, b, t) {
  t = clamp((t - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function section(curve, t) {
  let i = 0;
  while (i < curve.length - 2 && t > curve[i + 1][0]) i++;
  const a = curve[max(0, i - 1)],
    b = curve[i],
    c = curve[i + 1],
    d = curve[min(curve.length - 1, i + 2)];
  const span = c[0] - b[0],
    x = clamp((t - b[0]) / span);
  return b.map(
    (val, k) =>
      val +
      (c[k] - val) * x * x * (3 - 2 * x) +
      span *
        x *
        (1 - x) *
        (((1 - x) * (c[k] - a[k])) / (c[0] - a[0]) -
          (x * (d[k] - val)) / (d[0] - b[0])),
  );
}
function union(a, b, w) {
  const h = max(w - abs(a - b), 0);
  return min(a, b) - (0.25 * h * h) / w;
}
// Cross sections: height, centre X, centre Z, lateral and sagittal radii.
const torso = [
  [0.046, 0, -0.294, 0.014, 0.026],
  [0.093, 0, -0.293, 0.205, 0.226],
  [0.19, 0, -0.304, 0.315, 0.344],
  [0.347, 0, -0.284, 0.326, 0.373],
  [0.53, 0, -0.217, 0.321, 0.412],
  [0.71, 0, -0.116, 0.291, 0.457],
  [0.885, 0, 0.014, 0.301, 0.439],
  [1.028, 0, 0.101, 0.295, 0.403],
  [1.15, 0, 0.163, 0.268, 0.362],
  [1.32, 0, 0.217, 0.24, 0.288],
  [1.48, 0, 0.304, 0.183, 0.21],
  [1.565, 0, 0.337, 0.021, 0.022],
];
const thigh = [
  [0.015, 0.232, -0.298, 0.012, 0.021],
  [0.055, 0.255, -0.27, 0.116, 0.193],
  [0.131, 0.261, -0.265, 0.143, 0.271],
  [0.265, 0.272, -0.234, 0.159, 0.334],
  [0.406, 0.274, -0.201, 0.15, 0.328],
  [0.58, 0.261, -0.162, 0.138, 0.298],
  [0.694, 0.232, -0.127, 0.097, 0.208],
  [0.773, 0.207, -0.089, 0.035, 0.038],
];
const fore = [
  [0.042, 0.128, 0.393, 0.024, 0.044],
  [0.09, 0.129, 0.387, 0.079, 0.093],
  [0.159, 0.128, 0.371, 0.079, 0.081],
  [0.275, 0.129, 0.332, 0.073, 0.088],
  [0.43, 0.144, 0.277, 0.084, 0.104],
  [0.564, 0.158, 0.241, 0.1, 0.131],
  [0.681, 0.17, 0.212, 0.118, 0.158],
  [0.824, 0.184, 0.175, 0.135, 0.176],
  [0.956, 0.17, 0.155, 0.128, 0.18],
  [1.082, 0.159, 0.162, 0.102, 0.127],
  [1.159, 0.123, 0.179, 0.022, 0.038],
];
const hock = [
  [0.021, 0.302, -0.146, 0.025, 0.062],
  [0.059, 0.309, -0.119, 0.091, 0.182],
  [0.139, 0.311, -0.139, 0.098, 0.211],
  [0.204, 0.314, -0.246, 0.087, 0.148],
  [0.247, 0.31, -0.246, 0.03, 0.074],
];
function sectionDistance(x, z, row) {
  const a = x - row[1],
    b = z - row[2],
    r = row[3],
    s = row[4];
  return (sqrt((a * a) / (r * r) + (b * b) / (s * s)) - 1) * min(r, s);
}
const coatTan = color(0x987d68),
  coatRed = color(0x745d4c),
  dark = color(0x332a24),
  warm = color(0xc0a37f),
  milk = color(0xd3be9f);
// Mackerel tabby, following the spine and wrapping over shoulders and the flank.
function brindle(x, y, z) {
  const u = abs(x),
    back = smooth(0.19, -0.37, z),
    chest = smooth(0.21, 0.435, z);
  const c = coatTan.clone();
  const noise =
    sin(21 * z + 14 * y + 5 * x) + 0.47 * sin(11 * y - 27 * x + 9 * z);
  const ripple =
    sin(39 * y + 52 * z + 38 * x) * 0.34 +
    0.42 * sin(61 * z - 54 * x + 37 * y) +
    0.21 * cos(84 * y + 29 * x - 26 * z);
  const grain =
    sin(101 * x + 129 * y + 36 * z) + 0.61 * cos(77 * y - 152 * z + 88 * x);
  const wave =
    0.65 * sin(17 * y - 6 * z + 9 * u) +
    0.37 * sin(17 * y + 18 * z + 9 * x) +
    0.27 * sin(37 * y + 28 * z - 23 * x) +
    0.14 * sin(44 * y + 92 * z) +
    0.17 * grain;
  const trunk =
    y * 31 -
    19 * z +
    u * 11 +
    wave +
    1.6 * cos(9 * u + 3 * y) +
    0.73 * cos(7 * y + 11 * z);
  const branching =
    0.68 * sin(18 * y + 11 * z) + 0.41 * sin(11 * y - 12 * x) + 0.18 * noise;
  const flank =
    trunk + 0.79 * sin(11 * y + 14 * x + 0.65 * noise) + 0.22 * ripple;
  const legs = smooth(0.74, 0.37, y) * smooth(0.09, 0.24, z);
  const dorsal = smooth(0.16, 0.05, u) * smooth(0.03, -0.2, z);
  const belly =
    smooth(0.29, 0.0, u) * smooth(-0.09, 0.21, z) * smooth(0.82, 0.6, y);
  c.lerp(coatRed, 0.054 + 0.55 * back).lerp(
    warm,
    0.12 + (0.24 + 0.08 * noise) * (1 - back) + 0.14 * ripple,
  );
  c.lerp(milk, max(0.71 * belly, 0.24 * chest));
  const split =
    smooth(
      0.28,
      0.92,
      cos(flank * 0.65 + 0.66 * sin(z * 9 - u * 5) + 0.2 * wave) +
        0.23 * ripple,
    ) * smooth(0.1, 0.77, sin(y * 7 + u * 12));
  let stripes = max(
    smooth(0.12, 0.72, cos(flank) + branching * 0.49 + 0.22 * ripple),
    0.75 * split,
  );
  const bars = smooth(
    0.12,
    0.86,
    cos(
      47 * y +
        1.55 * sin(11 * z + 5 * x) +
        1.4 * sin(11 * x + 2 * y) +
        0.33 * ripple,
    ) +
      0.23 * noise,
  );
  const collar = smooth(
    0.1,
    0.89,
    cos(42 * y + 3 * cos(8 * u) + 1.09 * sin(9 * z) + wave * 0.51) +
      0.14 * grain,
  );
  stripes += (bars - stripes) * legs;
  stripes += (collar - stripes) * smooth(0.59, 0.79, y) * chest;
  stripes = clamp(
    stripes * (0.962 + 0.113 * sin(y * 13 + z * 17) + 0.097 * ripple),
  );
  const spine =
    smooth(0.098, 0.014, u + 0.012 * ripple + 0.01 * noise) *
    smooth(0.09, -0.16, z);
  const ridges =
    smooth(0.65, 0.94, cos(73 * u + 3 * y + 0.32 * noise + 0.21 * ripple)) *
    dorsal;
  c.lerp(
    dark,
    max(max(spine * 0.99, 0.85 * ridges), stripes * (1 - 0.5 * belly)),
  );
  const bib =
    smooth(0.33, 0.51, z) *
    smooth(0.52, 0.81, y) *
    smooth(0.23, 0.043, u - 0.016 * noise - 0.012 * ripple);
  const sock =
    smooth(0.316, 0.124, y + 0.021 * noise + 0.014 * ripple) *
    smooth(0.057, 0.25, z);
  c.lerp(milk, max(0.116 * sock, 0.273 * bib));
  const occlusion =
    0.97 -
    0.52 * smooth(0.98, 1.34, y) * chest -
    0.33 * smooth(0.17, 0.037, u) * smooth(0.64, 0.39, y);
  return c.multiplyScalar(
    occlusion +
      0.073 * noise +
      0.082 * ripple +
      0.091 * grain +
      0.077 * sin(y * 67 + 23 * z),
  );
}
// Combine the spine profile, forelegs, folded hind limbs and hocks as a
// single implicit surface. Marching cubes is only used during construction.
function sculpt() {
  const N = 112,
    mat = new T.MeshStandardMaterial({ roughness: 0.89, vertexColors: true });
  const mc = new MarchingCubes(N, mat, false, false, 112000);
  mc.isolation = 0;
  const spanX = 0.595,
    spanZ = 0.7,
    spanY = 0.86;
  for (let j = 0; j < N; j++) {
    const y = spanY * ((2 * j) / N - 1) + 0.79;
    const body = section(torso, y),
      haunch = section(thigh, y),
      shin = section(fore, y),
      heel = section(hock, y);
    const asym = section(fore, y + 0.007);
    for (let k = 0; k < N; k++) {
      const z = spanZ * ((2 * k) / N - 1) - 0.04;
      for (let i = 0; i < N; i++) {
        const x = spanX * ((2 * i) / N - 1),
          u = abs(x);
        let d = y > 0.046 && y < 1.565 ? sectionDistance(u, z, body) : 1;
        if (y > 0.015 && y < 0.773)
          d = union(d, sectionDistance(u, z, haunch), 0.087);
        if (y > 0.021 && y < 0.247)
          d = union(d, sectionDistance(u, z, heel), 0.044);
        if (y > 0.042 && y < 1.159)
          d = union(
            d,
            sectionDistance(
              u,
              z - (x > 0 ? -0.048 : 0.063) * smooth(0.7, 0.12, y),
              x > 0 ? asym : shin,
            ),
            0.012 + 0.093 * smooth(0.46, 0.955, y),
          );
        mc.field[i + N * (j + N * k)] = -d;
      }
    }
  }
  mc.update();
  // Weld positions, retaining the smooth gradient normals. The 15-bit strides
  // keep the three quantised coordinates independent at this model scale.
  const pos = [],
    norm = [],
    col = [],
    directions = [],
    indices = [],
    hash = new Map();
  const v = new V();
  for (let i = 0; i < mc.count * 3; i += 3) {
    const x = mc.positionArray[i] * spanX,
      y = mc.positionArray[i + 1] * spanY + 0.79,
      z = mc.positionArray[i + 2] * spanZ - 0.04;
    const key =
      Math.round(x * 15500) +
      Math.round(y * 15500) * 32768 +
      Math.round(z * 15500) * 1073741824;
    if (hash.has(key)) {
      indices.push(hash.get(key));
      continue;
    }
    hash.set(key, pos.length / 3);
    indices.push(pos.length / 3);
    pos.push(x, y, z);
    v.set(
      mc.normalArray[i] / spanX,
      mc.normalArray[i + 1] / spanY,
      mc.normalArray[i + 2] / spanZ,
    ).normalize();
    norm.push(v.x, v.y, v.z);
    const c = brindle(x, y, z);
    c.multiplyScalar(0.83 + 0.17 * smooth(0, 0.29, y));
    col.push(c.r, c.g, c.b);
    const chest = smooth(0.13, 0.41, z),
      hip = smooth(0.74, 0.37, y) * smooth(0.13, -0.1, z);
    v.set(
      0.32 * x + 0.12 * sin(7 * z + 5 * y),
      -0.96 + 0.42 * hip,
      -0.54 + 0.71 * chest - 0.21 * hip,
    ).normalize();
    directions.push(v.x, v.y, v.z);
  }
  mc.geometry.dispose();
  const g = new T.BufferGeometry();
  for (const [name, arr] of [
    ["position", pos],
    ["normal", norm],
    ["color", col],
    ["comb", directions],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
  g.setIndex(indices);
  return new T.Mesh(g, mat);
}
function tail() {
  const curve = new T.CatmullRomCurve3(
    [
      [0, 0.182, -0.573],
      [0.127, 0.12, -0.693],
      [0.332, 0.101, -0.746],
      [0.531, 0.094, -0.707],
      [0.668, 0.09, -0.602],
      [0.721, 0.083, -0.448],
      [0.72, 0.082, -0.289],
      [0.674, 0.081, -0.121],
      [0.661, 0.081, 0.056],
      [0.721, 0.08, 0.226],
      [0.811, 0.081, 0.322],
      [0.928, 0.086, 0.364],
      [1.029, 0.087, 0.34],
    ].map((p) => new V(p[0], p[1], p[2])),
  );
  const steps = 134,
    sides = 36,
    frames = curve.computeFrenetFrames(steps, false);
  const pos = [],
    col = [],
    uv = [],
    comb = [],
    idx = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps,
      p = curve.getPointAt(u),
      a = frames.normals[i],
      b = frames.binormals[i],
      c = frames.tangents[i];
    let radius =
      (0.071 + 0.006 * sin(PI * u) - 0.022 * u) *
      sqrt(max(0.00005, 1 - ((u > 0.957 ? u - 0.957 : 0) / 0.043) ** 2));
    for (let j = 0; j < sides; j++) {
      const t = (TAU * j) / sides;
      let q = p
        .clone()
        .addScaledVector(a, radius * cos(t))
        .addScaledVector(b, radius * sin(t));
      pos.push(q.x, q.y, q.z);
      uv.push(u, j / sides);
      comb.push(c.x, c.y, c.z);
      const f = 0.28 * sin(t * 3 + 12 * u) + 0.36 * cos(t * 2 - 15 * u);
      const wobble = 0.27 * cos(7 * t + 31 * u) + 0.29 * sin(4 * t + 62 * u);
      const ring = smooth(
        -0.1,
        0.81,
        cos(66 * u + 0.75 * f + 0.46 * sin(29 * u) + wobble) +
          0.28 * sin(71 * u + 2.7) +
          0.33 * wobble,
      );
      let color = coatTan
        .clone()
        .lerp(warm, 0.21 + 0.16 * f)
        .lerp(dark, 0.98 * ring)
        .lerp(dark, smooth(0.824, 0.903, u + 0.012 * f))
        .multiplyScalar(0.85 + 0.16 * wobble + 0.08 * sin(41 * t + 143 * u));
      col.push(color.r, color.g, color.b);
      if (i) {
        const a = i * sides + j,
          b = i * sides + ((j + 1) % sides);
        idx.push(a - sides, b - sides, a, b - sides, b, a);
      }
    }
  }
  // Close both ends without introducing duplicate vertices along the seam.
  for (let i = 1; i < sides - 1; i++) {
    const end = sides * steps;
    idx.push(0, i + 1, i, end, end + i, end + i + 1);
  }
  const g = new T.BufferGeometry();
  for (const [name, arr] of [
    ["position", pos],
    ["color", col],
    ["comb", comb],
    ["uv", uv],
  ])
    g.setAttribute(
      name,
      new T.Float32BufferAttribute(arr, name === "uv" ? 2 : 3),
    );
  g.setIndex(idx);
  g.computeVertexNormals();
  return new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  );
}
function paw(d, front) {
  const x = d * (front ? 0.128 : 0.319),
    z = front ? (d > 0 ? 0.372 : 0.503) : 0.032,
    bend = d * (front ? 0.139 : 0.217);
  const scale = front ? 0.79 : 0.748;
  const digits = [],
    pads = [];
  function dome(geos, cx, cy, cz, rx, ry, rz, a = 0) {
    const g = new T.SphereGeometry(1, 18, 14);
    g.scale(rx, ry, rz).rotateY(a).translate(cx, cy, cz);
    geos.push(g);
  }
  dome(digits, 0, 0.082, -0.015, 0.117, 0.082, 0.135);
  dome(pads, 0, 0.02, -0.036, 0.065, 0.0185, 0.062);
  for (let j = 0; j < 4; j++) {
    const t = (j - 1.5) / 1.5,
      z = 0.088 - 0.035 * t * t;
    dome(
      digits,
      0.084 * t,
      0.061 - 0.006 * t * t,
      z,
      0.045 - 0.006 * t * t,
      0.059 - 0.005 * t * t,
      0.073 - 0.008 * t * t,
      0.22 * t,
    );
    dome(pads, 0.079 * t, 0.014, z + 0.001, 0.021, 0.013, 0.028, 0.22 * t);
  }
  function make(arr, c) {
    const g = mergeGeometries(arr);
    for (const p of arr) p.dispose();
    g.scale(scale, scale, scale).rotateY(bend).translate(x, 0, z);
    const mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ color: c, roughness: 0.82 }),
    );
    return mesh;
  }
  const paw = make(digits, color(0xffffff));
  const colors = [],
    v = paw.geometry.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const dx = v.getX(i) - x,
      dy = v.getY(i),
      dz = v.getZ(i) - z;
    const c = milk
      .clone()
      .lerp(
        coatTan,
        0.67 + 0.22 * smooth(0.055, 0.122, dy) + 0.08 * sin(38 * dx + 25 * dz),
      );
    c.lerp(
      dark,
      0.71 *
        smooth(0.22, 0.8, cos(110 * dx - 10 * dz * d)) *
        smooth(0.047, 0.128, dz),
    );
    c.multiplyScalar(
      (front ? 0.58 : 0.39) +
        0.28 * smooth(0.006, 0.078, dy) +
        0.035 * sin(91 * dx + 36 * dy - 62 * dz),
    );
    colors.push(c.r, c.g, c.b);
  }
  paw.material.vertexColors = true;
  paw.geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const hair = [];
  for (let i = 0; i < paw.geometry.attributes.position.count; i++)
    hair.push(0.055 * d, -0.47, 0.881);
  paw.geometry.setAttribute("comb", new T.Float32BufferAttribute(hair, 3));
  return [paw, make(pads, 0x654541)];
}
export function body() {
  const group = new T.Group();
  function add(m, zone) {
    m.userData.zone = zone;
    if (zone !== "pads") m.userData.fur = zone;
    m.name = "Tabby_" + zone;
    group.add(m);
  }
  add(sculpt(), "body");
  add(tail(), "tail");
  for (let d of [-1, 1])
    for (let f of [true, false]) {
      const [foot, cushions] = paw(d, f);
      add(foot, "paw");
      add(cushions, "pads");
    }
  return group;
}
