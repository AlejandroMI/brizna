import * as T from "three";
import { attention, bell, randomStream, ease, rig } from "./motion";
import { sculpt, gradient, replaceDonor } from "./sculpt";
import { mirrored, leg, antenna } from "./bugKit";
import { fibres } from "./fibres";
import { wings } from "./wings";

const yellow = 0xf5b826,
  black = 0x141111,
  amber = 0xb75f14;
const anatomy = {
  wasp: [
    [
      [0.077, -0.032, 0.274],
      [0.117, -0.131, 0.339],
      [0.279, -0.149, 0.384],
      [0.304, -0.303, 0.591],
      [0.353, -0.377, 0.66],
      [0.386, -0.393, 0.719],
    ],
    [
      [0.094, -0.046, 0.129],
      [0.189, -0.106, 0.084],
      [0.362, -0.032, 0.04],
      [0.498, -0.275, -0.073],
      [0.614, -0.368, -0.109],
      [0.667, -0.391, -0.163],
    ],
    [
      [0.087, -0.046, 0.003],
      [0.169, -0.067, -0.106],
      [0.407, -0.025, -0.219],
      [0.528, -0.232, -0.491],
      [0.587, -0.373, -0.604],
      [0.613, -0.39, -0.714],
    ],
  ],
  fly: [
    [
      [0.119, -0.071, 0.358],
      [0.231, -0.184, 0.427],
      [0.381, -0.141, 0.544],
      [0.344, -0.366, 0.733],
      [0.329, -0.488, 0.88],
      [0.324, -0.49, 0.946],
    ],
    [
      [0.147, -0.079, 0.176],
      [0.221, -0.149, 0.137],
      [0.482, -0.091, 0.204],
      [0.601, -0.354, 0.376],
      [0.668, -0.485, 0.471],
      [0.723, -0.492, 0.525],
    ],
    [
      [0.126, -0.08, -0.028],
      [0.219, -0.149, -0.139],
      [0.429, -0.073, -0.357],
      [0.541, -0.414, -0.503],
      [0.669, -0.486, -0.68],
      [0.713, -0.49, -0.752],
    ],
  ],
};
function gaster(s, wasp) {
  const color = wasp
    ? gradient(0x110e0c, 0x211810, 0x6a380e, 0xe68c0e, 0xffc329)
    : gradient(0x181819, 0x2d2b24, 0x4f4a38, 0x625e55, 0x3e3f3c);
  const sections = wasp ? 6 : 5;
  const path = wasp
    ? [
        [0, 0, -0.071],
        [0, 0.004, -0.196],
        [0, 0.019, -0.47],
        [0, -0.031, -0.762],
        [0, -0.108, -0.977],
      ]
    : [
        [0, -0.081, -0.021],
        [0, -0.078, -0.237],
        [0, -0.089, -0.452],
        [0, -0.142, -0.632],
        [0, -0.21, -0.808],
      ];
  const controls = new T.CatmullRomCurve3(path.map((q) => new T.Vector3(...q)));
  const X = new T.Vector3(1, 0, 0),
    Y = new T.Vector3();
  let h, center, axis, width, phase;
  s.grid(76, 144, (u, t, p, n) => {
    if (!u) {
      center = controls.getPoint(t);
      axis = controls.getTangent(t);
      Y.crossVectors(X, axis).normalize();
      phase = (t * sections) % 1;
      const segment = 0.963 + 0.045 * Math.sin(Math.PI * phase);
      width =
        (wasp ? 0.234 : 0.299) *
        Math.sin(Math.PI * t) ** (wasp ? 0.733 : 0.492) *
        segment;
      width += wasp ? 0.015 * (1 - t) : 0.05 * (1 - t);
      h = width * (wasp ? 0.967 : 0.835);
    }
    const a = -u * Math.PI * 2;
    const side = Math.cos(a),
      top = Math.sin(a);
    p.copy(center)
      .addScaledVector(X, width * side)
      .addScaledVector(Y, h * top);
    n.copy(X)
      .multiplyScalar(side)
      .addScaledVector(Y, top)
      .addScaledVector(axis, (t - 0.515) * (wasp ? 1.56 : 1.291));
    if (wasp) {
      const notch = 0.299 * Math.exp(-42 * side * side);
      const dots =
        ease(0.091, 0.027, Math.abs(Math.abs(side) - 0.614)) *
        ease(0.182, 0.034, Math.abs(phase - 0.58)) *
        Math.max(0, top);
      const stamp =
        phase - 0.473 - notch - 0.082 * Math.cos(a * 4) - dots * 0.682;
      const ring = ease(-0.031, 0.057, stamp) * ease(0.049, 0.231, t);
      return color((0.079 + 0.898 * ring) * (0.941 + 0.056 * Math.cos(a * 7)));
    }
    const band = ease(0.803, 0.989, phase);
    const dorsal = ease(0.71, 1, top);
    return color(
      0.461 +
        0.333 * Math.sin(7 * a + Math.floor(t * 5) * 3.14) -
        0.288 * band -
        0.276 * dorsal,
    );
  });
}
function thorax(s, wasp) {
  const color = wasp
    ? gradient(0x0f0d0e, 0x231e18, 0x71612b, 0xf2bc24)
    : gradient(0x1e1e1e, 0x4d483e, 0x5f625e, 0x979c92);
  const width = wasp ? 0.219 : 0.295;
  s.ball(
    [0, 0.034, wasp ? 0.138 : 0.157],
    [width, wasp ? 0.203 : 0.282, wasp ? 0.297 : 0.351],
    (u, v, p) => {
      const { x, y, z } = p;
      if (wasp) {
        const saddle =
          ease(0.039, 0.017, Math.abs(z - 0.295 + 0.71 * x * x)) *
          ease(0.063, 0.136, Math.abs(x));
        const d =
          ease(0.052, 0.031, Math.abs(Math.abs(x) - 0.098)) *
          ease(0.047, 0.018, Math.abs(z + 0.025));
        const spot =
          ease(0.035, 0.003, Math.abs(z - 0.09)) *
          ease(0.144, 0.203, Math.abs(x));
        return color(
          0.128 +
            0.812 * Math.max(saddle, d, spot) * ease(0.014, 0.127, y) +
            0.036 * Math.sin(v * 214),
        );
      }
      const stripe =
        ease(0.026, 0.009, Math.abs(Math.abs(x) - 0.063)) +
        ease(0.026, 0.01, Math.abs(Math.abs(x) - 0.149));
      return color(
        0.619 -
          0.509 * stripe * ease(0.092, 0.261, y) +
          0.073 * Math.cos(23 * u + 16 * v),
      );
    },
    [0, 0, 0],
    91,
    61,
  );
  if (wasp) {
    s.tube(
      [
        [0, 0.011, -0.051],
        [0, 0.007, -0.103],
        [0, 0.011, -0.205],
      ],
      [0.103, 0.047, 0.061],
      black,
    );
    s.ball([0, 0.109, 0.391], [0.152, 0.125, 0.09], 0x201916);
  } else {
    // The smaller hind wings of Diptera have become paired halteres.
    for (const side of [-1, 1]) {
      s.tube(
        [
          [side * 0.167, 0.021, -0.08],
          [side * 0.268, 0.026, -0.151],
          [side * 0.324, 0.033, -0.2],
        ],
        [0.014, 0.01, 0.014],
        0xb59055,
      );
      s.ball([side * 0.324, 0.033, -0.2], [0.028, 0.036, 0.031], 0xdbb975);
    }
  }
}
function face(s, lenses, wasp) {
  const color = gradient(0x161313, 0x33231a, 0x9a5711, 0xf9b719);
  if (wasp) {
    s.ball(
      [0, 0.054, 0.507],
      [0.242, 0.204, 0.179],
      (u, v, p) => {
        const { x, y, z } = p;
        const stripe =
          ease(0.079, 0.039, Math.abs(Math.abs(x) - 0.094)) *
          ease(0.196, 0.237, y) *
          ease(0.405, 0.544, z);
        const mask =
          (1 - stripe) * ease(0.106, 0.152, y) +
          ease(0.192, 0.264, Math.abs(x));
        const mark =
          ease(0.041, 0.019, Math.abs(x)) *
          ease(-0.064, -0.024, y) *
          ease(0.158, 0.065, y);
        const hook =
          ease(0.069, 0.051, Math.abs(x)) *
          ease(0.031, 0.017, Math.abs(y + 0.025));
        const base = ease(0.389, 0.457, z);
        return color(
          0.97 - 0.89 * Math.max(mask, mark, hook, 0.871 * (1 - base)),
        );
      },
      [0, 0, 0],
      74,
      54,
    );
  } else {
    s.ball(
      [0, 0.021, 0.573],
      [0.304, 0.253, 0.208],
      (u, v, p) => new T.Color(Math.abs(p.x) < 0.073 ? 0x635e51 : 0x393834),
      [0, 0, 0],
      47,
      43,
    );
    s.tube(
      [
        [0, -0.106, 0.712],
        [0, -0.188, 0.754],
        [0, -0.286, 0.674],
      ],
      [0.067, 0.048, 0.035],
      0x291e1a,
    );
    s.ball([0, -0.286, 0.691], [0.072, 0.043, 0.071], 0x403328);
  }
  for (const sign of [-1, 1]) {
    const mirror = (pts) => mirrored(sign, pts);
    if (wasp) {
      lenses.ball(
        [sign * 0.171, 0.077, 0.583],
        [0.091, 0.141, 0.096],
        0x1a1614,
        [-0.302, 0.152 * sign, 0.338 * sign],
        36,
        27,
      );
      s.tube(
        mirror([
          [0.059, -0.073, 0.58],
          [0.095, -0.123, 0.628],
          [0.072, -0.157, 0.692],
          [0.021, -0.169, 0.706],
        ]),
        [0.051, 0.044, 0.024, 0],
        (u, v) => color(0.87 - 0.791 * v),
      );
      s.ball([sign * 0.084, -0.017, 0.639], [0.046, 0.062, 0.032], yellow, [
        -0.044,
        0.125 * sign,
        0,
      ]);
      antenna(
        s,
        mirror([
          [0.068, 0.096, 0.666],
          [0.097, 0.175, 0.734],
          [0.173, 0.282, 0.801],
          [0.313, 0.321, 0.907],
          [0.421, 0.269, 1.016],
          [0.472, 0.213, 1.027],
        ]),
        0.021,
        [0x151210, 0x402614, 0x21170f],
        false,
      );
    } else {
      lenses.ball(
        [sign * 0.186, 0.061, 0.649],
        [0.168, 0.222, 0.151],
        0xa91c13,
        [-0.281, 0.165 * sign, 0.127 * sign],
        57,
        43,
      );
      s.ball([sign * 0.039, 0.011, 0.771], [0.022, 0.051, 0.035], 0x27201f);
      antenna(
        s,
        mirror([
          [0.029, 0.026, 0.772],
          [0.072, 0.071, 0.822],
          [0.118, 0.144, 0.849],
        ]),
        0.005,
      );
    }
  }
}
export function aerial(source, id) {
  const wasp = id === "wasp";
  const s = sculpt(),
    lenses = sculpt();
  gaster(s, wasp);
  thorax(s, wasp);
  face(s, lenses, wasp);
  for (const sign of [-1, 1])
    for (const path of anatomy[id]) {
      leg(
        s,
        mirrored(sign, path),
        wasp ? 0.031 : 0.034,
        wasp
          ? [black, 0x49240a, yellow, amber]
          : [0x100d0d, 0x231b16, 0x463c32, 0x141312],
        wasp ? 3 : 7,
      );
    }
  const rand = randomStream(377);
  if (!wasp)
    for (let k = 0; k < 227; k++) {
      const u = rand() * Math.PI * 2,
        v = rand() * Math.PI;
      const X = Math.cos(u) * Math.sin(v),
        Y = Math.sin(u) * Math.sin(v),
        Z = Math.cos(v);
      const q = new T.Vector3(0.288 * X, 0.034 + 0.274 * Y, 0.157 + 0.341 * Z);
      const d = new T.Vector3(X, Y, Z - 0.816).normalize();
      s.tube(
        [q.toArray(), q.addScaledVector(d, 0.036 + 0.061 * rand()).toArray()],
        [0.0029, 0],
        black,
        { sides: 4, steps: 2 },
      );
    }
  replaceDonor(source, s, { roughness: 0.511, metalness: 0.104 });
  const r = rig((x, y, z, w, k) => {
    const a = Math.abs(x);
    w[k] =
      ease(0.251, 0.456, z) * ease(-0.186, -0.017, y) * ease(0.451, 0.263, a);
    if (wasp && z > 0.737 && y > 0.061) w[k] = 1;
    w[k + 3] = ease(-0.116, -0.343, z) * ease(0.419, 0.239, a);
  }, id);
  r.bind(source);
  const eyes = lenses.mesh({
    roughness: wasp ? 0.254 : 0.369,
    metalness: 0.174,
    envMapIntensity: 0.91,
  });
  eyes.name = "CompoundEyes";
  r.bind(eyes, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
       #include <color_fragment>
       vec2 field=vec2(89.*vFacet.x,49.*vFacet.y);
       field.x+=.5*mod(floor(field.y),2.);
       float radius=length(fract(field)-.5);
       diffuseColor.rgb*=1.089-.584*smoothstep(.282,.476,radius);
     `,
    );
    shader.vertexShader =
      "varying vec2 vFacet;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vFacet=uv;",
      );
    shader.fragmentShader = "varying vec2 vFacet;\n" + shader.fragmentShader;
  });
  source.add(eyes);
  function comb({ x, y, z }, direction) {
    const side = Math.abs(x);
    if (side > (wasp ? 0.243 : 0.305) || z > 0.422 || y < -0.131) return 0;
    direction.set(x * 1.14, -0.38, -1);
    return wasp ? 0.007 : 0.017;
  }
  const spec = {
    r,
    comb,
    count: wasp ? 36000 : 68000,
    length: wasp ? 0.011 : 0.024,
    width: 0.000562,
  };
  fibres(source, id, spec, { glsl: "", extra() {} });
  wings(source, spec, wasp);
  const glance = attention(id, 1.39, true),
    head = [0, 0.031, 0.376],
    waist = [0, 0, -0.063];
  const hinge = wasp ? [0.127, 0.167, 0.159] : [0.184, 0.143, 0.119];
  const left = [-hinge[0], hinge[1], hinge[2]];
  spec.tick = (time) => {
    const roll = glance(time);
    r.set(0, head, 0.129 * roll.y, 0.271 * roll.x, 0.084 * roll.z);
    const flutter =
      bell(time - 0.304, 3.456, 1.217) +
      0.538 * bell(time - 2.214, 4.997, 0.441);
    // Slow-motion wing sweeps separated by rests avoid frequency aliasing at 30 Hz.
    const phase = time * (wasp ? 31.3 : 36.4) + 0.431 * Math.sin(4.713 * time);
    const lift =
      (wasp ? 0.874 : 0.548) * flutter * Math.sin(phase) +
      0.023 * Math.sin(5.278 * time);
    const twist = flutter * 0.273 * Math.cos(phase);
    r.set(1, left, twist, twist * 0.647, -lift);
    r.set(2, hinge, twist, -twist * 0.647, lift);
    r.set(
      3,
      waist,
      0.064 * Math.sin(time * 4.631) + 0.13 * flutter,
      0.062 * roll.x,
      0,
      0,
      0,
      0,
      1.013,
      1 + 0.019 * Math.sin(5.431 * time),
      1,
    );
  };
  return spec;
}
