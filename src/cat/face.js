import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const { cos, sin, abs, min, max, sqrt, exp, PI, hypot } = Math,
  V = T.Vector3;
const mix = (a, b, t) => a + (b - a) * t,
  sat = (t) => min(1, max(0, t)),
  sm = (a, b, x) => {
    const u = sat((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
const gaussian = (x, y) => exp(-x * x - y * y);
const eye = (x, y) => {
  const u = (abs(x) - 0.19) / 0.082;
  if (abs(u) > 2) return abs(u);
  const h = (y - 1.58 - 0.012 * u - 0.002 * u * u) / 0.061;
  let v = h;
  for (let k = 0; k < 4; k++) {
    const t = max(-1, min(v, 1));
    v =
      h /
      max(
        0.47,
        1 -
          0.147 * u * u -
          0.123 * u * t -
          0.06 * max(0, t) +
          0.042 * max(0, -t) +
          0.028 * Math.sign(x),
      );
  }
  return hypot(u, v);
};
// Adult tabby cranium, zygomatic arches and a pair of converging muzzle pads.
function radius(y) {
  return (
    0.465 *
    (1 -
      0.064 * gaussian((y - 1.637) / 0.118, 0) -
      0.289 * sm(1.457, 1.18, y) +
      0.052 * sm(1.613, 1.809, y))
  );
}
function front(x, y) {
  const a = abs(x),
    v = y - 1.56;
  const f = sqrt(max(0, 1 - (x / radius(y)) ** 2 - (v / 0.398) ** 2));
  const e = eye(x, y);
  let z = 0.35 + 0.399 * f;
  const cheeks = 0.056 * gaussian((a - 0.266) / 0.132, (y - 1.457) / 0.108);
  const bridge = 0.108 * gaussian(a / 0.088, (y - 1.433) / 0.124);
  const pads =
    0.148 * gaussian((a - 0.081) / 0.146, (y - 1.367) / 0.102) +
    0.03 * gaussian((a - 0.074) / 0.071, (y - 1.342) / 0.047);
  const chin = 0.201 * gaussian(a / 0.128, (y - 1.259) / 0.073);
  const brow = 0.021 * gaussian((a - 0.19) / 0.143, (y - 1.666) / 0.056);
  const mouth =
    0.017 * gaussian(a / 0.015, (y - 1.366) / 0.063) +
    0.025 *
      gaussian(
        (a - 0.05) / 0.098,
        (y - 1.31 - 0.015 * gaussian(a / 0.031, 0)) / 0.018,
      );
  z += (cheeks + bridge + pads + chin + brow - mouth) * sm(0, 0.29, f);
  const socket = 0.689 - 0.48 * (a - 0.19) - 0.014 * sm(0.85, 0, e);
  return mix(z, socket, sm(1.48, 0.966, e));
}
function pattern(x, y, z) {
  const a = abs(x),
    j =
      0.004 * sin(189 * x + sin(y * 96)) +
      0.004 * sin(68 * y + 41 * x) +
      0.003 * cos(56 * x + 62 * z);
  const b = a + j,
    f = sm(0.245, 0.61, z);
  const wave =
    0.081 * sin(x * 98 + y * 51 - z * 113) +
    0.076 * cos(x * 203 - y * 189 + z * 109);
  const grain =
    0.17 * sin(373 * x + 241 * y + 185 * z + 1.7 * sin(51 * x)) +
    0.142 * cos(238 * x - 321 * y + 217 * z);
  const c = new T.Color(0x75614f),
    put = (hex, t) => c.lerp(new T.Color(hex), sat(t));
  const dark = 0x37291f;
  put(0xb68b60, (0.69 + wave) * f);
  // Longitudinal bands over the skull. Break the marks up around the
  // brow, leaving light fur between the paired forehead stripes.
  const crown = sm(1.596, 1.687, y);
  const t = y - 1.634;
  const stripe = b + 0.007 * cos(23 * z + 6 * b) - 0.005 * sin(28 * y + 15 * x);
  const center = sm(0.036, 0.008, abs(stripe - 0.019 + 0.014 * sin(22 * t)));
  const arch = sm(
    0.033,
    0.011,
    abs(stripe - 0.042 - 0.184 * t + 0.012 * sin(25 * t)),
  );
  const outer = sm(
    0.046,
    0.014,
    abs(stripe - 0.136 - 0.134 * t + 0.012 * sin(17 * t)),
  );
  const edge = sm(
    0.057,
    0.013,
    abs(stripe - 0.255 - 0.34 * t - 0.035 * sin(12 * t)),
  );
  const brow =
    sm(0.056, 0.013, abs(b - 0.107 - 0.19 * t)) *
    sm(1.581, 1.665, y) *
    sm(1.906, 1.691, y);
  put(0xdac095, 0.71 * brow);
  put(0x4e3e32, 0.45 * crown);
  put(
    0xcaaa84,
    0.83 * crown * sm(0.067, 0.016, abs(stripe - 0.093 - 0.174 * t)),
  );
  put(
    0x332820,
    crown *
      max(max((0.63 + wave) * center, arch), max(outer * 1.017, edge)) *
      (0.893 + wave),
  );
  put(
    0x322720,
    sm(0.033, 0.011, abs(b - 0.135 - 0.097 * t)) *
      sm(1.618, 1.679, y) *
      sm(1.782, 1.726, y) *
      f,
  );
  put(
    0x1e1713,
    0.7 *
      sm(0.15, 0.83, cos(y * 48 + 2 * sin(12 * x) + sin(11 * z)) + wave) *
      sm(0.36, 0.097, z),
  );
  const cheek = sm(0.118, 0.22, b) * sm(1.286, 1.446, y) * sm(1.655, 1.544, y);

  const jaw = 1.392 + 0.12 * (b - 0.216) + 0.024 * sin(15 * z) + j;
  put(0xb89668, 0.68 * cheek);
  put(
    dark,
    sm(0.04, 0.008, abs(y - jaw)) * sm(0.186, 0.343, b) * sm(0.128, 0.442, z),
  );
  put(
    dark,
    sm(0.041, 0.007, abs(y - jaw + 0.057 + 0.022 * sin(26 * z))) * 0.91 * cheek,
  );
  const e = eye(x, y);
  put(0xceb390, f * sm(1.94, 1.25, e));
  put(0xe9ce99, f * sm(1.56, 1.28, e) * 0.75 * sm(1.63, 1.53, y));
  put(0x1a1410, f * sm(1.296, 1.027, e));
  put(
    0x2f2721,
    sm(0.244, 0.281, b) *
      sm(
        0.045,
        0.018,
        abs(y - 1.583 + 0.63 * (b - 0.282) - 0.024 * sin(12 * z) - j),
      ) *
      sm(0.142, 0.413, z),
  );
  put(
    0x413229,
    sm(0.061, 0.005, abs(y - 1.473 - 0.314 * (b - 0.196) - j)) *
      sm(0.115, 0.227, b) *
      sm(0.476, 0.311, b) *
      f,
  );
  // Dark tear tracks taper onto the bridge. Cream whisker pads graduate
  // to a light chin, with broken follicle rows at the base of each whisker.
  put(
    0x302723,
    sm(0.051, 0.008, abs(b - 0.111 - 0.37 * (y - 1.532))) *
      sm(1.439, 1.526, y) *
      sm(1.603, 1.557, y) *
      f,
  );
  put(
    0x735436,
    sm(0.104, 0.051, b) * sm(1.75, 1.55, y) * sm(1.328, 1.456, y) * f * 0.8,
  );
  put(
    0x453526,
    sm(0.031, 0.01, abs(y - 1.449 + 0.144 * b)) * sm(0.092, 0.044, b) * f,
  );
  const lip = sm(1.439, 1.368, y + 0.105 * b + j) * sm(0.222, 0.13, b);
  put(0xedd3a9, 0.88 * f * lip);
  put(0xf7ecda, 0.98 * f * sm(1.366, 1.268, y) * sm(0.251, 0.078, b));
  const rows = 0.021;
  put(
    0x452a17,
    sm(1.426, 1.394, y) *
      sm(1.321, 1.36, y) *
      sm(0.052, 0.08, b) *
      sm(0.19, 0.132, b) *
      sm(
        -0.34,
        0.73,
        cos((PI * 2 * (y - 0.173 * b - 0.004)) / rows) + 2 * wave,
      ) *
      f,
  );
  put(dark, sm(0.018, 0.004, a) * sm(1.422, 1.36, y) * sm(1.304, 1.33, y) * f);
  put(
    0x503b31,
    sm(0.021, 0.005, abs(y - 1.312 - 0.006 * cos(42 * x))) *
      sm(0.171, 0.052, a) *
      f,
  );
  return c.multiplyScalar(0.87 + 0.931 * wave + 1.16 * grain);
}
const elongate = (y, z) =>
  y - 0.07 * sm(1.523, 1.401, y) * sm(0.215, 0.71, z) * sm(1.161, 1.259, y);
export function face() {
  const group = new T.Group(),
    hairs = [],
    pale = [],
    ink = [];
  let seed = 2988;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  function param(n, m, sample, fur, flip = false) {
    const pos = [],
      color = [],
      length = [],
      idx = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [x, y, z, c, l] = sample(i / n, j / m);
        pos.push(x, elongate(y, z), z);
        color.push(c.r, c.g, c.b);
        length.push(l);
        if (i && j) {
          const k = j * (n + 1) + i;
          idx.push(
            ...(flip
              ? [k - n - 2, k - 1, k - n - 1, k - 1, k, k - n - 1]
              : [k - n - 2, k - n - 1, k - 1, k - 1, k - n - 1, k]),
          );
        }
      }
    const g = new T.BufferGeometry();
    for (const [key, arr, k] of [
      ["position", pos, 3],
      ["color", color, 3],
      ["furLength", length, 1],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, k));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.87,
        side: T.DoubleSide,
      }),
    );
    if (fur) {
      mesh.userData.fur = fur;
      mesh.name = "Tabby_" + fur;
    }
    group.add(mesh);
    return mesh;
  }
  param(
    268,
    152,
    (u, v) => {
      const a = 2 * PI * (u - 0.5),
        t = (v - 0.5) * PI,
        y = 1.56 + 0.398 * sin(t),
        x = radius(y) * cos(t) * sin(a);
      const z = cos(a) > 0 ? front(x, y) : 0.35 + 0.405 * cos(t) * cos(a);
      const f = sm(0.38, 0.69, z),
        a1 = abs(x);
      const length =
        mix(1.06, 0.58, f) *
        mix(
          1,
          0.29,
          sm(0.216, 0.071, a1) * sm(1.511, 1.382, y) * sm(1.29, 1.342, y) * f,
        ) *
        mix(1, sm(0.978, 1.26, eye(x, y)), f);
      return [x, y, z, pattern(x, y, z), length];
    },
    "head",
  );
  function strand(set, ps, r, steps = 12, sides = 5, end = 0.05) {
    const path = new T.CatmullRomCurve3(
        ps.map(([x, y, z]) => new V(x, elongate(y, z), z)),
      ),
      g = new T.TubeGeometry(path, steps, r, sides, false),
      q = g.attributes.position;
    const temp = new V();
    for (let j = 0; j <= steps; j++) {
      const point = path.getPointAt(j / steps);
      for (let i = 0; i <= sides; i++) {
        const k = j * (sides + 1) + i;
        temp.fromBufferAttribute(q, k).lerp(point, ((1 - end) * j) / steps);
        q.setXYZ(k, temp.x, temp.y, temp.z);
      }
    }
    set.push(g);
  }
  function dot(set, p, r) {
    const g = new T.SphereGeometry(1, 10, 8);
    g.scale(...r).translate(p[0], elongate(p[1], p[2]), p[2]);
    set.push(g);
  }
  // Nose leather with folded alae and a fine vertical philtrum.
  const nose = param(
    88,
    32,
    (u, v) => {
      const a = (u - 0.5) * PI * 2,
        t = (v - 0.5) * PI,
        y = 1.415 + sin(t) * 0.043 - 0.006 * sm(0.29, 0.98, sin(t)),
        x = 0.066 * sin(a) * cos(t) * (1 + 0.886 * sin(t));
      const z = 0.909 + 0.043 * cos(a) * cos(t) + 0.003 * sin(t);
      const c = new T.Color(0x281813).lerp(
        new T.Color(0xb36444),
        sat(
          0.53 +
            sin(t) * 0.31 +
            0.24 * rand() -
            0.64 * abs(sin(a)) -
            0.77 * sm(0.42, 0.91, sin(t)),
        ),
      );
      return [x, y, z, c, 0];
    },
    null,
  );
  nose.userData.nose = true;
  for (const s of [-1, 1]) {
    strand(
      ink,
      [
        [0.063 * s, 1.419, 0.936],
        [0.044 * s, 1.418, 0.945],
        [0.036 * s, 1.416, 0.945],
        [0.028 * s, 1.401, 0.944],
      ],
      0.0076,
      10,
      6,
      0.68,
    );
    const mouth = [];
    for (let j = 0; j <= 15; j++) {
      let x = j * 0.0085 * s,
        y = 1.31 + 0.015 * gaussian(x / 0.031, 0) + 0.029 * (j / 15) ** 3;
      mouth.push([x, y, front(x, y) + 0.002]);
    }
    strand(ink, mouth, 0.0045, 30, 6, 0.24);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 4; k++) {
        const x = s * (0.065 + 0.033 * k + 0.012 * (j % 2) + rand() * 0.014),
          y = 1.395 - 0.019 * j + 0.006 * k + rand() * 0.007;
        const z = front(x, y);
        dot(ink, [x, y, z], [0.0077, 0.0057, 0.0057]);
        const len = 0.355 + rand() * 0.228,
          lift = 0.028 - 0.11 * j + 0.12 * rand();
        const bend = 0.046 + rand() * 0.049,
          fan = 0.212 - 0.039 * k - 0.032 * j + 0.036 * sin(41 * x + 32 * y),
          sweep = 0.093 + 0.033 * k + 0.019 * j,
          arc = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          arc.push([
            x + s * t * len,
            y + t * (lift + bend) - t * t * (bend + 0.046),
            z - 0.003 + fan * t - sweep * t * t,
          ]);
        }
        strand(hairs, arc, 0.00144 + rand() * 0.00076, 24);
      }
    for (let i = 0; i < 5; i++) {
      const x = s * (0.14 + rand() * 0.059),
        y = 1.712 + rand() * 0.042,
        z = front(x, y);
      strand(
        hairs,
        [
          [x, y, z - 0.005],
          [x + 0.05 * s, y + 0.097, z + 0.064],
          [
            x + s * (0.135 + 0.11 * rand()),
            y + 0.097 + rand() * 0.057,
            z + 0.062,
          ],
        ],
        0.00092,
      );
    }
    // Each pinna is a hollow, swept, tapering cone with a rolled helix and fine guard hairs.
    function pinna(a, v) {
      const h = sin(v * PI * 0.5),
        width =
          (0.154 + 0.132 * h + 0.028 * sin(PI * h)) *
          sqrt(1 - h ** 1.19) *
          (1 - 0.42 * h);
      const t = sin(a);
      const x =
        0.189 + (0.23 + 0.021 * s) * h + 0.026 * sin(PI * h) + width * t;
      const y = 1.582 + (0.567 - 0.012 * s) * h - 0.062 * t * (1 - h);
      const outer = 0.425 - 0.079 * h - 0.145 * t * (1 - h);
      const c = cos(a);
      const z =
        outer +
        (0.237 * c -
          0.286 * max(0, c) ** 2.61 +
          0.096 *
            gaussian((h - 0.449) / 0.073, (t - 0.633) / 0.443) *
            max(0, c)) *
          sqrt(1 - h);
      return [s * x, y, z];
    }
    param(
      92,
      54,
      (u, v) => {
        const a = 2 * PI * (u - 0.5),
          [x, y, z] = pinna(a, v);
        const c = new T.Color(0x3d342f).lerp(
          new T.Color(0x69554b),
          0.25 + rand() * 0.47,
        );
        const inner = sm(0.15, 0.65, cos(a));
        c.lerp(new T.Color(0xc6ac8b), sm(0.5, 0.2, abs(cos(a) - 0.36)) * 0.94);
        c.lerp(
          new T.Color(0x231815).lerp(
            new T.Color(0xc99682),
            0.109 + 0.691 * v + 0.197 * rand() + 0.133 * sin(28 * v + 3 * a),
          ),
          inner,
        );
        return [x, y, z, c, mix(1, 0.112, inner)];
      },
      "ear",
      s < 0,
    );
    for (let j = 0; j < 310; j++) {
      const inside = rand() > 0.256,
        v = rand() * 0.59 + 0.12,
        a = (inside ? -1 : 1) * (0.87 + 0.298 * rand());
      const [x, y, z] = pinna(a, v),
        l = (1 - v) * (0.09 + rand() * 0.155),
        dx = (inside ? 1 : -1) * s * l;
      strand(
        pale,
        [
          [x, y, z - 0.004],
          [
            x + 0.32 * dx,
            y + l * (0.056 + 0.156 * rand()),
            z + (inside ? -0.001 : 0.009),
          ],
          [
            x + 0.864 * dx,
            y + l * (0.047 + rand() * 0.381),
            z - (inside ? 0.021 : 0.003),
          ],
        ],
        0.00074 + rand() * 0.00122,
        6,
        3,
      );
    }
  }
  const phil = [];
  for (let i = 0; i <= 9; i++) {
    let y = 1.382 - 0.0064 * i;
    phil.push([0, y, front(0, y) + 0.002]);
  }
  strand(ink, phil, 0.004, 16, 6, 0.87);
  for (const [parts, color, roughness] of [
    [ink, 0x231815, 0.84],
    [pale, 0xd3c0a5, 0.73],
    [hairs, 0xe9dfd2, 0.48],
  ]) {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({ color, roughness }),
    );
    if (parts === pale) mesh.userData.earFringe = true;
    if (parts !== ink) {
      mesh.userData.noShadow = true;
      mesh.material.emissive.setHex(0x443d33);
    }
    for (const geometry of parts) geometry.dispose();
    group.add(mesh);
  }
  return group;
}
