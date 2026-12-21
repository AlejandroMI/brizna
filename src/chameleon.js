import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Common chameleon. Coordinates in the sagittal plane, z towards the viewer.
const { sin, cos, PI, abs, max, min } = Math,
  tau = 2 * PI,
  V = T.Vector3;
const mix = (a, b, t) => a + (b - a) * t,
  sat = (x) => max(0, min(1, x)),
  smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const col = (x) => new T.Color(x),
  blend = (a, b, t) => a.lerp(col(b), sat(t));
function rng() {
  let seed = 488;
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
// Tileable relief shared by the two turrets, the body and all four limbs.
// Vary pigment per granule and store it in linear space.
function scales() {
  const rand = rng(),
    n = 31,
    size = 512;
  const cells = Array.from({ length: n * n }, () => [
    0.135 + 0.73 * rand(),
    0.135 + 0.73 * rand(),
    0.24 + 0.76 * rand() ** 0.59,
    rand(),
  ]);
  const height = new Float32Array(size * size),
    albedo = new Uint8Array(size * size * 4);
  const sine = Float32Array.from({ length: size }, (_, i) =>
    sin((tau * i * 7) / size),
  );
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x * n) / size + 0.095 * sine[y],
        v = (y * n) / size + 0.087 * sine[x],
        i = y * size + x;
      let d = 10,
        e = 10,
        value = 1,
        pigment = 0;
      for (let b = Math.floor(v) - 1; b <= Math.floor(v) + 1; b++)
        for (let a = Math.floor(u) - 1; a <= Math.floor(u) + 1; a++) {
          const c = cells[((b + n) % n) * n + ((a + n) % n)],
            r = (u - a - c[0]) ** 2 + (v - b - c[1]) ** 2;
          if (r < d) {
            e = d;
            d = r;
            value = c[2];
            pigment = c[3];
          } else e = min(e, r);
        }
      // Rounded crown with a soft crease around each scale.
      const delta = Math.sqrt(e) - Math.sqrt(d),
        edge = smooth((delta + 0.02) * 4.09),
        dome = Math.max(0, 1 - 2.67 * d) ** 1.37,
        grain = rand() - 0.5;
      height[i] =
        (0.26 * edge + 0.74 * dome) * (0.61 + 0.43 * value) + 0.05 * grain;
      const luminance =
        (0.33 + 0.67 * edge) * value * (0.66 + 0.43 * dome + 0.09 * grain);
      albedo.set(
        [
          min(255, 255 * luminance * (0.76 + 0.41 * pigment)),
          min(255, 255 * luminance * (0.93 + 0.13 * pigment)),
          min(255, 255 * luminance * (1.15 - 0.4 * pigment)),
          255,
        ],
        i * 4,
      );
    }
  return relief(albedo, height, size);
}
function relief(albedo, height, size) {
  const normals = new Uint8Array(size * size * 4);
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = at(x - 1, y) - at(x + 1, y),
        dy = at(x, y - 1) - at(x, y + 1),
        dz = 0.54;
      const scale = 126.5 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      normals.set(
        [128 + scale * dx, 128 + scale * dy, 128 + scale * dz, 255],
        4 * (x + y * size),
      );
    }
  function tex(bytes) {
    const t = new T.DataTexture(bytes, size, size);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }
  return { map: tex(albedo), normalMap: tex(normals) };
}

// Interpolate dimensions as well as positions along each sculpted section.
function section(rows, t) {
  const s = sat(t) * (rows.length - 1),
    i = min(rows.length - 2, s | 0),
    u = s - i;
  const a = rows[max(0, i - 1)],
    b = rows[i],
    c = rows[i + 1],
    d = rows[min(rows.length - 1, i + 2)];
  return b.map(
    (v, k) =>
      T.MathUtils.lerp(v, c[k], smooth(u)) +
      0.5 * u * (1 - u) * ((1 - u) * (c[k] - a[k]) - u * (d[k] - v)),
  );
}
export function chameleon() {
  const model = new T.Group(),
    random = rng(),
    batches = new Map(),
    eyes = [];
  const skin = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.67,
    normalScale: new T.Vector2(0.71, 0.71),
    ...scales(),
  });
  const matte = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
  });
  function batch(geom, material) {
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(geom);
  }
  function detail(center, radii, color, angle = 0, material = matte) {
    const g = new T.SphereGeometry(
        1,
        radii[1] > 0.04 ? 18 : radii[0] < 0.025 ? 7 : 16,
        radii[1] > 0.04 ? 10 : radii[0] < 0.025 ? 5 : 10,
      ),
      c = col(color),
      colors = [];
    g.scale(...radii)
      .rotateZ(angle)
      .translate(...center);
    for (let i = 0; i < g.attributes.position.count; i++)
      colors.push(c.r, c.g, c.b);
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    batch(g, material);
  }
  // Parallel transport for the fingers, vertical sections for the trunk.
  // Optional planar cap UVs prevent a starburst at the tip of the muzzle.
  function sweep(
    rows,
    paint,
    {
      steps = 6,
      sides = 16,
      loops = 2,
      material = skin,
      vertical = 0,
      shape,
      axis = [0, 0, 1],
      density = 1.94,
      cap = 0,
      span = 0.0001,
      conform,
    } = {},
  ) {
    const positions = [],
      colors = [],
      uv = [],
      indices = [],
      length = (rows.length - 1) * steps;
    let bin = new V(...axis),
      last,
      travel = 0;
    for (let i = 0; i <= length; i++) {
      const t = i / length,
        r = section(rows, t),
        p = new V(...r),
        tan = new V(...section(rows, t + span))
          .sub(new V(...section(rows, t - span)))
          .normalize();
      if (vertical)
        tan
          .lerp(new V(-1, 0, 0), smooth(vertical - t * (rows.length - 1)))
          .normalize();
      const up = tan.clone().cross(bin).normalize();
      bin = up.clone().cross(tan).normalize();
      if (last) travel += p.distanceTo(last);
      last = p;
      const around = typeof loops === "function" ? loops(t, r) : loops;
      for (let j = 0; j <= sides; j++) {
        const a = tau * (j / sides - 0.5),
          h = cos(a),
          w = sin(a);
        const [dy, dz] = shape
          ? shape(r, h, w, t, a)
          : [h * r[3], w * (r[4] ?? r[3])];
        const q = p.clone().addScaledVector(up, dy).addScaledVector(bin, dz);
        conform?.(q);
        const c =
          typeof paint === "function" ? paint(q, h, t, a, r) : col(paint);
        positions.push(q.x, q.y, q.z);
        colors.push(c.r, c.g, c.b);
        if (cap && i <= cap) uv.push(q.z * density, q.y * density);
        else uv.push(travel * density, (j / sides - 0.5) * around);
        if (i && j) {
          const v = positions.length / 3 - 1;
          indices.push(
            v - sides - 2,
            v - 1,
            v,
            v - sides - 2,
            v,
            v - sides - 1,
          );
        }
      }
      if (cap && i === cap) {
        positions.push(...positions.slice(-3 * (sides + 1)));
        colors.push(...colors.slice(-3 * (sides + 1)));
        for (let j = 0; j <= sides; j++)
          uv.push(travel * density, (j / sides - 0.5) * around);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setAttribute(
      "normal",
      new T.BufferAttribute(new Float32Array(positions.length), 3),
    );
    g.userData = { sides, cap };
    g.setIndex(indices);
    batch(g, material);
  }
  // Normals are calculated once, after posing. Join coincident positions
  // at UV seams without joining their texture coordinates.
  function smoothSeams(g, parts) {
    g.computeVertexNormals();
    const normal = g.attributes.normal,
      a = new V(),
      b = new V();
    function weld(i, j) {
      a.fromBufferAttribute(normal, i)
        .add(b.fromBufferAttribute(normal, j))
        .normalize();
      normal.setXYZ(i, a.x, a.y, a.z);
      normal.setXYZ(j, a.x, a.y, a.z);
    }
    let start = 0;
    for (const part of parts) {
      const { sides, cap } = part.userData;
      const end = start + part.attributes.position.count;
      if (sides) {
        const stride = sides + 1;
        for (let i = start; i < end; i += stride) weld(i, i + sides);
        if (cap) {
          const base = start + cap * stride;
          for (let j = 0; j < stride; j++) weld(base + j, base + j + stride);
        }
      }
      start = end;
    }
  }

  const marbling = (x, y, z) =>
    0.4 * sin(11 * x + 17 * y + 2 * sin(12 * z + 9 * x)) +
    0.21 * sin(29 * x - 27 * y + sin(28 * y)) +
    0.16 * cos(58 * x + 36 * y + 23 * z) +
    0.11 * sin(92 * x - 65 * y);
  // Spine in profile. Compact rib cage, compressed sides and a broad root to
  // the prehensile tail. The tip curls in depth as the bend gets tighter.
  const trunk = [
    [0.976, 0.445, 0, 0.01, 0.012],
    [0.814, 0.414, 0, 0.302, 0.238],
    [0.643, 0.379, 0, 0.408, 0.245],
    [0.475, 0.356, 0, 0.473, 0.256],
    [0.22, 0.313, 0, 0.524, 0.292],
    [-0.064, 0.29, 0, 0.531, 0.304],
    [-0.34, 0.262, 0, 0.507, 0.301],
    [-0.602, 0.246, 0, 0.459, 0.278],
    [-0.812, 0.186, 0, 0.369, 0.239],
    [-1.004, 0.148, 0, 0.277, 0.203],
    [-1.174, 0.102, 0, 0.206, 0.17],
    [-1.352, 0.068, 0, 0.163, 0.148],
    [-1.52, 0.04, 0, 0.146, 0.138],
  ];
  const turns = 36;
  for (let i = 0; i <= turns; i++) {
    const t = i / turns,
      a = 1.554 + 12.67 * t,
      r = 0.452 * (1 - t) ** 1.32 + 0.061,
      w = (0.119 * (1 - t) ** 1.18 + 0.019) * (1 - 0.96 * t ** 44);
    trunk.push([
      -1.765 + r * cos(a),
      -0.493 + 1.01 * r * sin(a),
      -0.061 * t - 0.012 * sin(a - 1.6),
      w,
      0.975 * w,
    ]);
  }
  // Chamaeleo chamaeleon has broken cream flank
  // streaks, olive rosettes, a light throat and a much darker lateral fold.
  const mottling = (x, y, z) =>
    marbling(1.63 * x + 0.26, 1.87 * y - 0.13, 1.95 * z);
  function pigment(x, y, z, h) {
    const l = marbling(x, y, z),
      m = mottling(x, y, z);
    const c = blend(
      col(0x427334),
      0xbddd3e,
      0.55 + 0.23 * h + 0.62 * l + 0.36 * m,
    );
    blend(c, 0x348752, 0.84 * smooth(0.37 - 0.59 * l + 0.67 * m));
    blend(c, 0xe7d967, 0.85 * smooth((m - 0.43) * 4.1));
    return c;
  }
  function pattern({ x, y, z }, h, t) {
    const n = marbling(x, y, z),
      m = mottling(x, y, z),
      s = t * (trunk.length - 1),
      tail = smooth((s - 8.7) / 2.75);
    const c = pigment(x, y, z, h);
    const band = mix(
      sin(14 * x - 4 * y + 1.24 * sin(4.5 * y + 3 * x) + 1.4 * n),
      cos(9.8 * s ** 0.79 + 1.1 * m),
      tail,
    );
    const spot = smooth(
      (0.56 * band +
        0.7 * m +
        0.57 * n +
        0.38 * marbling(3.21 * x, 3.8 * y, 2.1 * z) +
        0.27 * sin(34 * y + 17 * z) -
        0.207) *
        4.15,
    );
    blend(c, 0x1d2b24, spot * 0.97);
    blend(c, 0x192f24, 0.81 * smooth((m + 0.48 * n - 0.52) * 7.2));
    blend(c, 0xe6dea2, smooth((-h - 0.58 + 0.09 * m) * 3.1) * 0.92);
    const line = abs(abs(h - 0.059 + 0.051 * n + 0.025 * sin(8 * x)) - 0.276);
    const dash = sin(x * 15.3 + 1.85 * h + n * 1.72 + 0.35 * m);
    blend(
      c,
      0x494a20,
      (1 - tail) *
        smooth((0.135 - line) * 17) *
        smooth((dash + 0.4) * 4) *
        0.69,
    );
    blend(
      c,
      0xfde792,
      (1 - tail) * smooth((0.106 - line) * 24) * smooth((dash + 0.36) * 4),
    );
    blend(
      c,
      0xfffcd2,
      (1 - tail) * smooth((0.052 - line) * 30) * smooth((dash + 0.46) * 4),
    );
    const fold = (x0, y0, r) =>
      1 - 0.69 * Math.exp(-((x - x0) ** 2 + (y - y0) ** 2) * r);
    const shadow =
      fold(0.565, 0.217, 14) * fold(-0.808, 0.037, 17) * fold(0.8, 0.594, 31);
    return c.multiplyScalar((0.81 + random() * 0.43) * mix(shadow, 1, tail));
  }
  function trunkShape(r, h, w, t, a) {
    const s = t * (trunk.length - 1),
      k = smooth((10 - s) / 1.93);
    const ripple =
      0.018 * cos(38 * r[0] + 5 * h + sin(8 * h)) +
      0.008 * sin(72 * r[0] - 4 * h) +
      0.008 * sin(132 * r[0] + 11 * a);
    const pleat =
      0.058 * Math.exp(-(((h + 0.58 + 0.086 * sin(4 * r[0])) / 0.085) ** 2));
    return [
      r[3] * h * (1 + 0.004 * sin(66 * r[0] + 4 * a)),
      r[4] * w * (1 - k * h * 0.395) * (1 + k * (ripple - pleat)),
    ];
  }
  sweep(trunk, pattern, {
    steps: 7,
    sides: 64,
    vertical: 10,
    loops: (t) => {
      const s = t * (trunk.length - 1);
      return (
        6.35 - 4.1 * smooth((s - 5.8) / 6.7) - 1.44 * smooth((s - 12) / 26)
      );
    },
    shape: trunkShape,
  });
  // Short irregular dorsal keel, becoming flush with the scales at the hip.
  for (let i = 0; i < 57; i++) {
    const s = 1.82 + i * 0.151,
      t = s / (trunk.length - 1),
      r = section(trunk, t),
      shape = trunkShape(r, 1, 0, t, 0),
      w = 0.018 * (1 - 0.73 * smooth((s - 5.8) / 3.3)),
      offset = r[1] + shape[0] - 0.008;
    const c = blend(col(0x445424), 0xb2ba41, random() * 0.92);
    sweep(
      [
        [r[0], offset - 0.017, 0, w * 0.5],
        [r[0], offset, 0, w * 0.94],
        [r[0] - 0.007, offset + w * 0.87, 0, w * 0.63],
        [r[0] - 0.015, offset + w * (1.04 + random() * 0.58), 0, w * 0.065],
      ],
      (_, h, t) => c.clone().multiplyScalar(0.51 + 0.81 * t),
      { sides: 6, steps: 2, material: matte },
    );
  }
  // Scattered, slightly enlarged scales interrupt the skin relief.
  for (const side of [-1, 1])
    for (let i = 0; i < 114; i++) {
      const u = 2.3 + random() * 6.68,
        t = u / (trunk.length - 1),
        h = random() * 1.41 - 0.61,
        r = section(trunk, t),
        [y, z] = trunkShape(
          r,
          h,
          side * Math.sqrt(1 - h * h),
          t,
          side * Math.acos(h),
        ),
        radius = 0.004 + 0.006 * random();
      detail(
        [r[0], y + r[1], z - side * 0.004],
        [radius * 1.07, radius, 0.007],
        i % 5 === 0 ? 0xc1bd67 : i % 3 === 0 ? 0x728a32 : 0x30391d,
        -0.1,
      );
    }

  // Each cross section carries two extra landmarks: the mouth opening and the
  // supraocular ridge. All applied details are sampled from the deformed cheek.
  const skull = [
    [1.681, 0.387, 0, 0.002, 0.001, 0.387, 0.388],
    [1.663, 0.392, 0, 0.074, 0.094, 0.387, 0.417],
    [1.612, 0.395, 0, 0.139, 0.152, 0.381, 0.472],
    [1.479, 0.428, 0, 0.213, 0.228, 0.366, 0.619],
    [1.276, 0.456, 0, 0.301, 0.277, 0.341, 0.737],
    [1.088, 0.484, 0, 0.361, 0.303, 0.325, 0.722],
    [0.936, 0.516, 0, 0.393, 0.292, 0.257, 0.733],
    [0.825, 0.54, 0, 0.414, 0.261, 0.304, 0.749],
    [0.739, 0.557, 0, 0.359, 0.224, 0.438, 0.778],
    [0.689, 0.483, 0, 0.291, 0.164, 0.457, 0.648],
    [0.714, 0.374, 0, 0.083, 0.086, 0.371, 0.431],
  ];
  const eyeX = 1.259,
    eyeY = 0.566,
    eyeZ = 0.186;
  const bell = (u) => Math.exp(-u * u);
  const orbit = (x, y) => Math.hypot(x - eyeX, (y - eyeY) * 1.024);
  const line = (r, i) => (r[i] - r[1]) / r[3];
  function nostril(x, y) {
    return Math.hypot(
      (x - 1.523) / 0.021,
      (y - 0.449 + 0.33 * (x - 1.523)) / 0.014,
    );
  }
  function jawFolds(x, y) {
    return cos(
      126 *
        (y -
          0.271 * (x - 0.85) ** 2 +
          0.04 * sin(8 * x + 1.3 * y) +
          0.034 * sin(4 * y + 1.1 * x)),
    );
  }
  function cheekWidth(r, h, w) {
    const x = r[0],
      y = r[1] + h * r[3],
      top = max(h, 0),
      s = orbit(x, y),
      d = nostril(x, y);
    const ridge = bell((h - line(r, 6)) / 0.117),
      mouth = h - line(r, 5),
      jaw = bell(mouth / 0.067);
    const loose = smooth((-h - 0.42) * 3.7) * smooth((-mouth - 0.169) * 4.88);
    const neck = bell((x - 0.789 + 0.072 * h) / 0.037);
    const width =
      abs(w) ** 0.75 *
      r[4] *
      (1 -
        0.52 * top ** 1.59 +
        0.109 * ridge -
        0.049 * jaw +
        0.09 * bell((mouth + 0.21) / 0.15) -
        0.082 * bell((mouth + 0.353) / 0.094) +
        loose *
          (0.049 * jawFolds(x, y) +
            0.053 * sin(49 * y + 9 * x + 2.2 * sin(7 * x + y * 4))) -
        0.098 * neck +
        0.0065 * sin(112 * x + 29 * h));
    // The soft tissue hugs the rotating eye. Leave a small, shaded groove
    // around its visible cap, then blend back into the plane of the cheek.
    const rim =
      0.247 +
      0.137 * (eyeX - x) -
      0.103 * (y - eyeY) +
      0.018 * bell((s - 0.164) / 0.013) -
      0.008 * bell((s - 0.186) / 0.009);
    const orbitWeight = smooth((0.245 - s) / 0.077) * smooth(abs(w) * 2.15);
    const pore = 0.009 * bell((d - 1.42) / 0.51) - 0.007 * bell(d);
    return Math.sign(w) * (mix(width, rim, orbitWeight) + pore);
  }
  sweep(
    skull,
    ({ x, y, z }, h, t, a, r) => {
      const m = mottling(x, y, z),
        n = marbling(x, y, z),
        s = orbit(x, y),
        angle = Math.atan2(y - eyeY, x - eyeX),
        mouth = h - line(r, 5),
        ridge = h - line(r, 6);
      const c = pigment(x, y, z, h);
      const tear = sin(8 * angle + sin(7 * angle) * 0.83 + 3 * s + 0.92 * m);
      blend(
        c,
        0x263320,
        0.94 * smooth((tear + 0.47 * n + 0.52 * m - 0.19) * 1.62),
      );
      blend(c, 0x142412, smooth((m + 0.48 * n - 0.29) * 4.5));
      blend(c, 0xe6db86, 0.7 * smooth((-mouth - 0.035) * 2.68));
      blend(c, 0x283627, 0.88 * smooth((m + 0.35 * n - 0.26) * 7.4));
      blend(c, 0x282e17, 0.81 * bell((ridge + 0.102) / 0.095));
      blend(c, 0xcdca63, (0.57 + 0.48 * n) * bell(ridge / 0.09));
      blend(c, 0xe5d897, (0.52 + 0.47 * n) * bell((mouth - 0.064) / 0.101));
      blend(c, 0xf6e9a4, (0.69 + 0.38 * n) * bell((mouth + 0.083) / 0.093));
      blend(c, 0x292714, 0.91 * bell(mouth / 0.041));
      const socket = 1 - 0.86 * bell((s - 0.152) / 0.017);
      const neck = 1 - 0.59 * bell((x - 0.789 + 0.072 * h) / 0.043);
      const d = nostril(x, y);
      blend(c, 0xb6ab6f, 0.87 * bell((d - 1.42) / 0.81));
      blend(c, 0x211c11, smooth((1.36 - d) * 2.76));
      const fold =
        1 - (0.24 - 0.24 * jawFolds(x, y)) * smooth((-mouth - 0.201) * 4.76);
      return c.multiplyScalar(socket * neck * fold * (0.75 + 0.48 * random()));
    },
    {
      steps: 12,
      sides: 116,
      vertical: 12,
      cap: 24,
      loops: (t) =>
        1.12 +
        3.26 * smooth((t - 0.05) / 0.33) -
        1.04 * smooth((t - 0.71) / 0.19),
      shape: (r, h, w) => [r[3] * h, cheekWidth(r, h, w)],
    },
  );
  const lens = new T.MeshStandardMaterial({
    roughness: 0.19,
    vertexColors: true,
  });
  // A soft skylight and a small catchlight move across the cornea as it turns.
  // The view-space reflection stays aligned with the studio lights.
  lens.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      vec3 reflected = reflect(vec3(0.,0.,-1.),normal);
      float windowLight = dot(reflected,normalize(vec3(-.41,.56,1.)));
      float sky = pow(max(0.,reflected.y),3.);
      outgoingLight += vec3(.034,.048,.067)*sky +
        vec3(.85,.89,.92)*smoothstep(.976,.999,windowLight);
      #include <opaque_fragment>
      `,
    );
  };
  const thread = { sides: 8, steps: 3, material: matte };
  for (const side of [-1, 1]) {
    const cheek = (i, h, pad = 0) => {
      const r = section(skull, i / 10);
      return [
        r[0],
        r[1] + h * r[3],
        side * (cheekWidth(r, h, Math.sqrt(max(0, 1 - h * h))) + pad),
      ];
    };
    const seam = [],
      brow = [];
    for (let j = 0; j <= 96; j++) {
      const u = j / 96,
        i = 0.001 + 6.84 * u,
        r = section(skull, i / 10);
      const h = line(r, 5);
      seam.push([
        ...cheek(i, h, 0.001),
        (0.0031 + 0.00065 * cos(5.1 * u)) * (1 - 0.89 * u ** 14),
      ]);
    }
    sweep(seam, 0x2a2113, { ...thread, steps: 1 });
    for (let j = 0; j <= 48; j++) {
      const u = j / 48,
        i = 1.05 + 7.13 * u,
        r = section(skull, i / 10),
        h = line(r, 6),
        w = sin(PI * u) ** 0.54 * (0.012 + 0.007 * random());
      brow.push([...cheek(i, h, -0.005), w + 0.0005]);
    }
    sweep(
      brow,
      ({ x, y, z }, h) =>
        blend(
          col(0x272d20),
          0xaba957,
          0.26 + 0.55 * mottling(x, y, z) + 0.32 * h,
        ),
      { sides: 8, steps: 2, loops: 0.25, density: 1.55 },
    );
    const jaw = [];
    for (let j = 0; j <= 24; j++) {
      const u = j / 24,
        i = 7.65 - u * 1.6,
        h = 0.656 - 1.31 * u;
      jaw.push([
        ...cheek(i, h, -0.008),
        0.006 + (0.012 + 0.008 * random()) * sin(u * PI),
      ]);
    }
    sweep(
      jaw,
      ({ x, y, z }, h, t) =>
        blend(
          col(0x41491f),
          0xbabe47,
          0.27 + 0.34 * h + 0.78 * marbling(x, y, z),
        ),
      { sides: 8, steps: 2, loops: 0.37 },
    );
    // Independent turrets. The radial UV map is continuous across the front
    // of the fused eyelid. Short, uneven concentric folds surround the opening.
    const group = new T.Group();
    group.position.set(eyeX, eyeY, side * eyeZ);
    model.add(group);
    eyes.push({ group, side });
    const g = new T.SphereGeometry(1, 82, 60).rotateX(PI / 2);
    const p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        theta = Math.acos(max(-1, min(1, z))),
        a = Math.atan2(y, x),
        r = 0.187 * theta,
        f = sin(
          141 * r + 0.69 * sin(5 * a + 11 * r) + 0.34 * sin(9 * a + 28 * r),
        ),
        l = sin(7 * a + 0.64 * sin(4 * a) + r * 4.1),
        q = sin(33 * a + 4 * sin(9 * a) + r * 29),
        ridge = bell((r - 0.044) / 0.009),
        crease = bell((r - 0.032) / 0.007);
      const c = blend(
        col(0x48532d),
        0xc0cf5c,
        0.6 + 0.42 * l + 0.21 * f + 0.17 * q + 0.13 * cos(14 * a),
      );
      blend(c, 0x222c18, 0.88 * smooth(0.18 - 0.63 * l - 0.14 * f + 0.31 * q));
      blend(c, 0xc1bd63, 0.68 * smooth((0.071 - r) * 28));
      blend(c, 0xe3ce86, 0.89 * ridge);
      blend(c, 0x362a15, 0.91 * crease);
      c.multiplyScalar(
        (0.89 + 0.13 * f + 0.29 * random()) *
          (1 - 0.66 * smooth((r - 0.141) * 11)),
      );
      colors.push(c.r, c.g, c.b);
      const rad =
        0.175 +
        (0.0028 * f + 0.0014 * q + 0.0013 * l) * smooth((r - 0.039) * 31) +
        0.006 * ridge;
      p.setXYZ(i, x * rad, y * rad, z * rad);
      g.attributes.uv.setXY(i, r * cos(a) * 2.25, r * sin(a) * 2.25);
    }
    g.computeVertexNormals();
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    group.add(new T.Mesh(g, skin));
    // The amber iris and pupil share a single glossy corneal surface.
    const iris = new T.SphereGeometry(1, 56, 30).rotateX(PI / 2);
    const ep = iris.attributes.position,
      irisColor = [];
    for (let i = 0; i < ep.count; i++) {
      const x = ep.getX(i),
        y = ep.getY(i),
        a = Math.atan2(y, x),
        r = Math.hypot(x, y);
      const c = blend(
        col(0x875321),
        0xe3ad5a,
        0.41 + 0.29 * sin(19 * a) + 0.34 * random(),
      );
      blend(c, 0x0a0906, smooth((r - 0.784) * 16));
      blend(c, 0x030403, smooth((0.706 - r) * 32));
      irisColor.push(c.r, c.g, c.b);
    }
    iris.setAttribute("color", new T.Float32BufferAttribute(irisColor, 3));
    const cornea = new T.Mesh(iris, lens);
    cornea.scale.set(0.044, 0.043, 0.023);
    cornea.position.z = 0.168;
    group.add(cornea);
  }

  // Limbs and bark use the same local cylinder so the opposed pads wrap the
  // twig. The far side is half a stride ahead at the ankle.
  const perch = (x) => -0.437 + 0.104 * x + 0.022 * sin(4 * x);
  const girth = (x) =>
    0.085 + (0.039 * (1.54 - x)) / 2.641 + 0.005 * cos(7 * x);
  const barkRadius = (x, a) =>
    girth(x) *
    (1 +
      0.058 * sin(8 * a + 3 * x) +
      0.037 * sin(21 * a + sin(10 * x)) +
      0.027 * sin(43 * a + 71 * x) +
      0.074 * bell((x + 0.211) / 0.143) +
      0.112 * bell((x - 1.29) / 0.092));
  // Compress only the contact side of a pad against the uneven bark.
  function conformSole(q) {
    const y = perch(q.x),
      dy = q.y - y,
      d = Math.hypot(dy, q.z);
    const contact = barkRadius(q.x, Math.atan2(q.z, dy)) - 0.005;
    if (d > 0 && d < contact) {
      q.y = y + (dy * contact) / d;
      q.z *= contact / d;
    }
  }
  const grips = [];
  for (const side of [-1, 1])
    for (const front of [false, true]) {
      const foot = front
          ? side === 1
            ? 0.976
            : 0.608
          : side === 1
            ? -0.896
            : -0.514,
        top = perch(foot) + girth(foot),
        sign = front ? 1 : -1;
      grips.push(foot);
      const path = front
        ? [
            [0.708, 0.307, 0.106, 0.066, 0.088],
            [0.636, 0.282, 0.206, 0.139, 0.118],
            [0.586, 0.241, 0.287, 0.128, 0.116],
            [0.483, 0.206, 0.344, 0.108, 0.097],
            [0.403, 0.136, 0.385, 0.088, 0.083],
            [0.398, 0.069, 0.389, 0.072, 0.077],
            [0.451, 0.013, 0.374, 0.076, 0.079],
            [
              mix(0.486, foot, 0.23),
              mix(0.018, top, 0.235),
              0.334,
              0.096,
              0.088,
            ],
            [mix(0.486, foot, 0.74), mix(0.026, top, 0.7), 0.207, 0.069, 0.064],
            [foot - 0.051, top + 0.069, 0.097, 0.047, 0.061],
            [foot - 0.017, top + 0.051, 0.054, 0.047, 0.064],
            [foot, top + 0.036, 0.023, 0.042, 0.044],
            [foot, top + 0.026, 0.01, 0.006, 0.003],
          ]
        : [
            [-0.932, 0.132, 0.096, 0.117, 0.091],
            [-0.839, 0.113, 0.194, 0.151, 0.149],
            [-0.753, 0.094, 0.297, 0.157, 0.138],
            [-0.631, 0.076, 0.365, 0.124, 0.104],
            [-0.539, 0.031, 0.41, 0.091, 0.079],
            [-0.495, -0.031, 0.422, 0.079, 0.087],
            [-0.512, -0.096, 0.404, 0.072, 0.085],
            [
              mix(-0.523, foot, 0.186),
              mix(-0.083, top, 0.262),
              0.36,
              0.096,
              0.09,
            ],
            [
              mix(-0.523, foot, 0.76),
              mix(-0.052, top, 0.66),
              0.255,
              0.084,
              0.074,
            ],
            [foot + 0.049, top + 0.085, 0.13, 0.057, 0.065],
            [foot + 0.02, top + 0.061, 0.059, 0.052, 0.066],
            [foot - 0.011, top + 0.046, 0.025, 0.042, 0.055],
            [foot, top + 0.026, 0.01, 0.003, 0.003],
          ];
      const limb = ({ x, y, z }, h, t, a) => {
        const m = mottling(x, y, z),
          n = marbling(x, y, z),
          c = pigment(x, y, z, h);
        const mark = sin(t * 31 + 1.41 * n + 1.01 * m + 0.39 * cos(a * 3));
        blend(
          c,
          0x20301a,
          0.94 * smooth((mark * 0.57 + 0.61 * n + 0.55 * m - 0.21) * 2.34),
        );
        blend(c, 0x233d24, 0.92 * smooth((m + 0.48 * n - 0.38) * 6.7));
        blend(
          c,
          0xe1dd8b,
          0.45 * smooth((t - 0.53) * 2.34) + 0.18 * max(0, cos(a * 2)),
        );
        const crease = 1 - 0.31 * bell((t - 0.435) / 0.047);
        return c.multiplyScalar(
          (0.74 + 0.49 * random()) *
            crease *
            (0.48 + 0.5 * smooth((t - 0.061) * 6.6)),
        );
      };
      sweep(
        path.map(([x, y, z, r, w]) => [x, y, side * z, r, w]),
        limb,
        {
          sides: 26,
          steps: 5,
          span: 0.096,
          loops: (t) => 2.12 - 1.08 * smooth((t - 0.29) * 1.66),
          axis: [0.5, 0.85, 0],
          shape: (r, h, w, t, a) => {
            const ripple =
              1 +
              0.026 * sin(5 * a + 11 * t) +
              0.018 * cos(6 * a - 112 * t) +
              0.061 * bell((t - 0.428) / 0.091) * sin(201 * t + 1.4 * w);
            return [r[3] * h * ripple, r[4] * w * ripple];
          },
        },
      );
      for (const s of [-1, 1]) {
        // Front hand: three medial digits. Hind foot: three lateral digits.
        const digits = (s === side) === front ? 2 : 3;
        const span = digits === 3 ? 0.082 : 0.065;
        function pad(phi, dr, dx = 0) {
          const x = foot + dx + sign * (0.014 + 0.029 * sin(0.94 * phi)),
            r = mix(girth(x), barkRadius(x, s * phi), 0.59) + dr;
          return [x, perch(x) + r * cos(phi), s * r * sin(phi)];
        }
        const palm = [
          [...pad(-0.28, 0.032), 0.019, 0.025],
          [...pad(-0.02, 0.043), 0.047, span * 0.92],
          [...pad(0.45, 0.033), 0.046, span],
          [...pad(0.98, 0.029), 0.043, span * 0.934],
          [...pad(1.47, 0.026), 0.033, span * 0.91],
          [...pad(1.73, 0.021), 0.018, span * 0.64],
          [...pad(1.92, 0.024), 0.002, 0.003],
        ];
        function toeColor({ x, y, z }, h, t) {
          const c = blend(
            col(0x3e5523),
            0xc9cd65,
            0.31 +
              0.19 * t +
              0.41 * mottling(x, y, z) +
              0.33 * marbling(x, y, z),
          );
          return c.multiplyScalar(
            (0.84 + random() * 0.2) * (0.61 + 0.39 * s * h),
          );
        }
        sweep(palm, toeColor, {
          conform: conformSole,
          steps: 4,
          sides: 22,
          loops: 0.91,
          density: 2.46,
          axis: [1, 0, 0],
          shape: (r, h, w, t) => {
            const furrow =
              0.18 *
              smooth((t - 0.26) * 2.76) *
              cos(PI * (w * digits + digits));
            return [r[3] * h * (1 - furrow), r[4] * w];
          },
        });
        for (let d = 0; d < digits; d++) {
          const off = (d - (digits - 1) / 2) * 0.037,
            end = 2.1 - (0.095 * abs(off)) / 0.037 + 0.062 * random(),
            w = digits === 2 ? 0.023 : 0.019;
          sweep(
            [
              [...pad(1.22, 0.025, off * 0.83), 0.006],
              [...pad(1.53, 0.028, off * 0.88), w],
              [...pad(1.81, 0.023, off), w * 0.94],
              [...pad(end, 0.017, off * 1.07), 0.013],
              [...pad(end + 0.076, 0.018, off * 1.07), 0.004],
            ],
            toeColor,
            {
              conform: conformSole,
              steps: 3,
              sides: 9,
              loops: 0.33,
              axis: [1, 0, 0],
              density: 2.2,
            },
          );
          sweep(
            [
              [...pad(end - 0.09, 0.02, off * 1.06), 0.011],
              [...pad(end + 0.066, 0.023, off * 1.09), 0.009],
              [...pad(end + 0.21, 0.009, off * 1.11), 0.005],
              [...pad(end + 0.287, -0.0065, off * 1.14), 0.0004],
            ],
            (_, h, t) => blend(col(0x593e25), 0xc59b63, 0.61 * t + 0.21 * h),
            { ...thread, axis: [1, 0, 0] },
          );
        }
      }
    }

  // Tileable fissures with fine mottled lichen, stretched along the grain.
  function barkMap() {
    const n = 256,
      rand = rng(),
      height = new Float32Array(n * n),
      albedo = new Uint8Array(n * n * 4);
    const field = (cols, rows) => {
      const values = Float32Array.from(
        { length: cols * rows },
        () => rand() - 0.5,
      );
      return (x, y) => {
        const u = (x / n + 2) * cols,
          v = (y / n + 2) * rows,
          ix = Math.floor(u),
          iy = Math.floor(v),
          t = smooth(u - ix),
          at = (a, b) => values[(a % cols) + cols * (b % rows)];
        return mix(
          mix(at(ix, iy), at(ix + 1, iy), t),
          mix(at(ix, iy + 1), at(ix + 1, iy + 1), t),
          smooth(v - iy),
        );
      };
    };
    const macro = field(5, 6),
      warp = field(7, 15),
      groove = field(11, 37),
      grain = field(38, 88),
      bloom = field(18, 18);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = x + y * n,
          warpY = y + 13 * macro(x, y) + 2 * warp(x, y),
          w = groove(x, warpY),
          fleck = grain(x, warpY),
          noise = rand() - 0.5,
          plate = smooth((w + fleck * 0.42 + 0.21) * 4.41),
          m = macro(x, y),
          lichen = smooth(
            (m + bloom(x, y) + 0.31 * fleck + 0.16 * noise - 0.37) * 10,
          );
        height[i] =
          0.52 * plate +
          0.36 * fleck +
          0.147 * noise +
          0.23 * w +
          0.16 * lichen;
        const l =
          0.33 +
          0.35 * plate +
          0.31 * m +
          0.43 * fleck +
          0.29 * noise +
          0.08 * w;
        albedo.set(
          [
            255 * sat(l + 0.13 * lichen),
            255 * sat(l + 0.29 * lichen),
            255 * sat(l + 0.23 * lichen),
            255,
          ],
          i * 4,
        );
      }
    return relief(albedo, height, n);
  }
  const wood = new T.MeshStandardMaterial({
    roughness: 0.92,
    vertexColors: true,
    ...barkMap(),
  });
  const stick = [];
  for (let j = 0; j <= 19; j++) {
    const x = 1.54 - j * 0.139;
    stick.push([x, perch(x), 0, girth(x)]);
  }
  const bark = ({ x, y, z }) => {
    const n = marbling(x, y, z),
      m = mottling(x, y, z);
    const c = blend(col(0x382921), 0x926a47, 0.33 + 0.38 * n + 0.39 * random());
    blend(c, 0xa19875, 0.21 + 0.55 * m);
    blend(c, 0xb7b199, smooth(4.5 * (m + n * 0.39 - 0.34)));
    return c;
  };
  sweep(
    stick,
    (pos, h, t, a) => {
      const x = pos.x,
        c = bark(pos);
      const shade = grips.reduce(
        (v, foot) => v * (1 - 0.74 * bell((x - foot) / 0.095)),
        1,
      );
      const ring = sin(21 * a + sin(8 * x)) + 0.31 * sin(55 * a + 5 * x);
      return c.multiplyScalar(
        (1 + 0.23 * ring) * mix(1, shade, smooth(1.09 + h)),
      );
    },
    {
      material: wood,
      steps: 6,
      sides: 58,
      vertical: stick.length,
      density: 1.04,
      loops: 1,
      shape: (r, h, w, t, a) => {
        const rad = barkRadius(r[0], a);
        return [h * rad, w * rad];
      },
    },
  );
  // Broken cambium edges and irregular, slightly offset growth rings.
  for (const [x, y, , radius] of [stick[0], stick[stick.length - 1]]) {
    const sign = Math.sign(x),
      p = [],
      uv = [],
      colors = [],
      index = [],
      sides = 58;
    for (let i = 0; i <= 11; i++) {
      const t = i / 11;
      for (let j = 0; j <= sides; j++) {
        const a = tau * (j / sides - 0.5),
          r = barkRadius(x, a) * t,
          lip = 0.011 * sin(7 * a + 0.5) + 0.003 * cos(33 * a),
          dx = 0.009 * (1 - t * t) + t ** 4 * (0.013 + lip);
        p.push(
          x + sign * (dx - 0.025 * t ** 33),
          y + cos(a) * r + 0.008 * (1 - t),
          sin(a) * r,
        );
        uv.push(0.28 * t * cos(a), 0.28 * t * sin(a));
        const tone = 0.57 + 0.18 * sin(38 * t + sin(a * 3)) + 0.29 * random();
        const c = blend(col(0x654730), 0xceaa77, tone);
        blend(c, 0x423429, smooth((t - 0.75) * 5.45));
        c.multiplyScalar(0.56 + 0.44 * random());
        colors.push(c.r, c.g, c.b);
        if (i && j) {
          const k = i * (sides + 1) + j;
          const tri = [
            k - sides - 2,
            k - 1,
            k,
            k - sides - 2,
            k,
            k - sides - 1,
          ];
          index.push(...(sign > 0 ? tri : tri.reverse()));
        }
      }
    }
    const cap = new T.BufferGeometry();
    cap.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    cap.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    cap.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    cap.setIndex(index);
    cap.computeVertexNormals();
    batch(cap, wood);
  }
  const sprig = {
    sides: 14,
    steps: 4,
    material: wood,
    density: 1.37,
    loops: 0.51,
  };
  sweep(
    [
      [1.207, perch(1.207), 0, 0.068],
      [1.279, -0.284, 0.018, 0.075],
      [1.333, -0.239, 0.027, 0.063],
      [1.393, -0.203, 0.049, 0.044],
      [1.418, -0.171, 0.053, 0.027],
      [1.445, -0.165, 0.049, 0.029],
      [1.469, -0.133, 0.054, 0.021],
      [1.475, -0.115, 0.049, 0.003],
    ],
    bark,
    sprig,
  );
  sweep(
    [
      [-0.162, perch(-0.162), -0.025, 0.071],
      [-0.246, -0.526, -0.061, 0.067],
      [-0.306, -0.61, -0.084, 0.041],
      [-0.381, -0.642, -0.111, 0.025],
      [-0.44, -0.667, -0.118, 0.014],
      [-0.463, -0.68, -0.122, 0.001],
    ],
    bark,
    sprig,
  );

  // Two folded leaves and short petioles on the lower spur.
  function leaf(base, tip, bow, span, normal) {
    const mid = base.clone().lerp(tip, 0.5).add(bow);
    const blade = new T.PlaneGeometry(1, 1, 12, 32),
      v = blade.attributes.position,
      cols = [];
    const curve = new T.QuadraticBezierCurve3(base, mid, tip),
      ridge = [];
    for (let j = 0; j <= 32; j++) {
      const u = j / 32,
        c = curve.getPoint(u),
        dir = curve.getTangent(u),
        lateral = normal.clone().cross(dir).normalize();
      const depth = dir.clone().cross(lateral).normalize();
      ridge.push([
        ...c.clone().addScaledVector(depth, 0.001).toArray(),
        0.0038 * (1 - u) + 0.0001,
      ]);
      for (let i = 0; i < 13; i++) {
        const w = i / 6 - 1;
        const rad =
          span *
          Math.pow(sin(PI * u), 1.04) *
          (1.12 - 0.41 * u) *
          (1 + 0.024 * cos(26 * u + 3 * w));
        const veins = sin(55 * u - 4.1 * abs(w) + 0.5 * sin(26 * u));
        const p = c
          .clone()
          .addScaledVector(lateral, w * rad)
          .addScaledVector(
            depth,
            rad *
              (abs(w) * 0.36 -
                0.19 * w * w +
                0.135 * sin(11 * u) * w +
                0.023 * veins +
                0.026 * sin(33 * u) * w * w),
          );
        v.setXYZ(j * 13 + i, ...p.toArray());
        const hue = blend(
          col(0x263e23),
          0x92a35b,
          0.106 +
            0.24 * u +
            0.12 * abs(w) +
            0.13 * veins +
            0.16 * random() +
            0.1 * sin(7 * u + abs(w)),
        );
        if (i === 6) hue.lerp(col(0x95a55a), 0.49);
        if (u > 0.84) hue.lerp(col(0x86613b), 0.51 * smooth((u - 0.84) / 0.14));
        cols.push(hue.r, hue.g, hue.b);
      }
    }
    sweep(ridge, 0x697f36, { ...thread, steps: 1, sides: 5 });
    blade.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    blade.computeVertexNormals();
    const inverted = blade.clone(),
      index = inverted.index;
    for (let i = 0; i < index.count; i += 3) {
      const tmp = index.getX(i);
      index.setX(i, index.getX(i + 1));
      index.setX(i + 1, tmp);
    }
    inverted.computeVertexNormals();
    batch(blade, matte);
    batch(inverted, matte);
  }
  sweep(
    [
      [-0.403, -0.656, -0.113, 0.011],
      [-0.441, -0.675, -0.111, 0.007],
      [-0.483, -0.692, -0.104, 0.004],
    ],
    0x586128,
    thread,
  );
  leaf(
    new V(-0.44, -0.674, -0.111),
    new V(-0.915, -0.969, 0.032),
    new V(-0.03, 0.095, 0.044),
    0.082,
    new V(0, 0.35, 1),
  );
  sweep(
    [
      [-0.374, -0.636, -0.106, 0.013],
      [-0.388, -0.674, -0.099, 0.008],
      [-0.388, -0.715, -0.086, 0.004],
    ],
    0x606735,
    thread,
  );
  leaf(
    new V(-0.387, -0.675, -0.099),
    new V(-0.343, -1.051, 0.109),
    new V(-0.074, -0.068, 0.011),
    0.062,
    new V(0.41, 0, 1),
  );

  // Pose the trunk in depth, including the branch, keeping all contacts.
  function bend(x, y, z) {
    const spine = 0.093 * sin(2.98 * x - 0.66) + 0.056 * x;
    const neck = smooth((x - 0.414) / 0.571) * smooth((y + 0.077) / 0.341);
    const angle = 0.139 * neck,
      roll = -0.041 * neck;
    const zz = z * cos(angle) + (x - 0.74) * sin(angle);
    return [
      0.74 + (x - 0.74) * cos(angle) - z * sin(angle),
      0.57 +
        (y - 0.57) * cos(roll) -
        zz * sin(roll) +
        0.026 * neck * (x - 0.35),
      zz * cos(roll) +
        (y - 0.57) * sin(roll) +
        spine * (1 - neck) +
        0.105 * neck +
        0.154 * smooth((-1.15 - x) * 1.5),
    ];
  }
  // Two relative pose shapes share a neutral mesh. The head, throat and eye
  // centres follow the same weights. The feet and branch have zero influence.
  function motion(x, y, z) {
    const torso =
      smooth((x + 0.93) / 0.63) *
      smooth((0.668 - x) / 0.533) *
      smooth((y + 0.136) / 0.237);
    const throat =
      smooth((x - 0.79) / 0.45) *
      smooth((0.333 - y) / 0.161) *
      smooth((y - 0.019) / 0.108);
    const neck = smooth((x - 0.254) / 0.686) * smooth((y + 0.104) / 0.301);
    const tail = smooth((-1.18 - x) / 0.31);
    const chest = [
      -0.006 * torso,
      0.031 * (y - 0.38) * torso - 0.027 * throat,
      0.078 * z * torso + 0.058 * z * throat,
    ];
    const pose = [
      (-0.117 * (z - 0.124) - 0.049 * (y - 0.493)) * neck +
        0.059 * (y + 0.489) * tail,
      0.047 * (x - 0.496) * neck - 0.059 * (x + 1.764) * tail,
      0.119 * (x - 0.493) * neck + 0.038 * tail,
    ];
    return [chest, pose];
  }
  for (const eye of eyes) {
    eye.rest = new V(...bend(...eye.group.position.toArray()));
    eye.turn = new V(...motion(...eye.rest.toArray())[1]);
    eye.group.position.copy(eye.rest);
  }
  const moving = [];
  for (const [m, parts] of batches) {
    const g = mergeGeometries(parts),
      pos = g.attributes.position;
    const active = m === skin || m === matte;
    if (active) {
      g.morphTargetsRelative = true;
      g.morphAttributes.position = Array.from(
        { length: 2 },
        () => new T.BufferAttribute(new Int16Array(pos.count * 3), 3, true),
      );
    }
    for (let i = 0; i < pos.count; i++) {
      const p = bend(pos.getX(i), pos.getY(i), pos.getZ(i));
      pos.setXYZ(i, ...p);
      if (active) {
        const [chest, turn] = motion(...p);
        g.morphAttributes.position[0].setXYZ(i, ...chest);
        g.morphAttributes.position[1].setXYZ(i, ...turn);
      }
    }
    smoothSeams(g, parts);
    // Keep positions and UVs at full precision. Normalized attributes keep
    // both pose targets and the granular detail within the mobile mesh budget.
    const n = g.attributes.normal.array,
      c = g.attributes.color.array,
      normals = new Int16Array(n.length),
      colors = new Uint8ClampedArray(c.length);
    for (let i = 0; i < n.length; i++) {
      normals[i] = Math.round(n[i] * 32767);
      colors[i] = c[i] * 255;
    }
    g.setAttribute("normal", new T.BufferAttribute(normals, 3, true));
    g.setAttribute(
      "color",
      new T.BufferAttribute(new Uint8Array(colors.buffer), 3, true),
    );
    const mesh = new T.Mesh(g, m);
    if (active) moving.push(mesh);
    model.add(mesh);
    for (const part of parts) part.dispose();
  }
  // Brief independent saccades, a few longer fixations, then a slow head turn.
  // Each key gives time (s), azimuth (rad), elevation (rad) and duration (s).
  const scan = [
    [
      [0, 0.58, 0.035, 0.23],
      [1.61, 0.14, -0.146, 0.21],
      [2.67, 0.24, -0.084, 0.13],
      [3.45, 0.79, 0.153, 0.31],
      [5.16, 0.91, 0.086, 0.16],
      [6.68, 0.326, -0.051, 0.37],
      [8.52, -0.088, 0.114, 0.24],
      [9.28, 0.19, 0.061, 0.14],
      [10.49, 0.58, 0.035, 0.41],
    ],
    [
      [0, 0.39, 0.151, 0.28],
      [0.69, 0.062, 0.032, 0.17],
      [2.13, 0.77, -0.126, 0.36],
      [3.43, 0.93, 0.108, 0.41],
      [5.87, 0.26, 0.061, 0.19],
      [7.32, -0.153, -0.18, 0.26],
      [9.07, 0.23, -0.145, 0.27],
      [10.14, 0.39, 0.151, 0.23],
    ],
  ];
  function tick(time) {
    const phase = time % 11.53;
    const breath =
      0.52 -
      0.42 * cos(2.16 * time + 0.49 * sin(0.9 * time)) -
      0.09 * cos(4.32 * time + 0.37);
    const turn =
      0.85 * smooth((phase - 3.54) / 1.21) -
      0.85 * smooth((phase - 6.37) / 1.66) +
      0.15 * sin(1.09 * time) * cos(0.351 * time);
    for (const mesh of moving) {
      mesh.morphTargetInfluences[0] = breath;
      mesh.morphTargetInfluences[1] = turn;
    }
    for (const { group, side, rest, turn: delta } of eyes) {
      const keys = scan[side > 0 ? 0 : 1];
      let k = 0;
      while (k + 1 < keys.length && keys[k + 1][0] <= phase) k++;
      const [start, yaw, pitch, duration] = keys[k],
        prev = keys[max(0, k - 1)],
        f = smooth((phase - start) / duration);
      group.position.copy(rest).addScaledVector(delta, turn);
      group.rotation.set(
        -mix(prev[2], pitch, f) - 0.039 * turn,
        (side > 0 ? 0 : PI) + side * mix(prev[1], yaw, f) - 0.115 * turn,
        0.049 * turn,
        "YXZ",
      );
    }
  }
  // Devices with reduced motion still get the intended neutral gaze.
  tick(0);

  return { model, tick };
}
