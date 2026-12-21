import * as T from "three";
import { attention, bell, randomStream, ease, rig } from "./motion";
import { sculpt, gradient, replaceDonor } from "./sculpt";
import { mirrored } from "./bugKit";
import { fibres } from "./fibres";

const offsets = [
  [
    [0.138, -0.052, 0.307],
    [0.265, -0.117, 0.381],
    [0.518, 0.082, 0.647],
    [0.553, 0.057, 0.69],
    [0.604, -0.171, 0.829],
    [0.654, -0.28, 0.881],
    [0.656, -0.337, 0.951],
  ],
  [
    [0.161, -0.091, 0.235],
    [0.263, -0.087, 0.278],
    [0.596, 0.118, 0.251],
    [0.652, 0.093, 0.267],
    [0.783, -0.148, 0.327],
    [0.871, -0.297, 0.338],
    [0.908, -0.337, 0.373],
  ],
  [
    [0.149, -0.093, 0.138],
    [0.263, -0.116, 0.104],
    [0.571, 0.136, -0.135],
    [0.645, 0.087, -0.167],
    [0.747, -0.148, -0.255],
    [0.831, -0.29, -0.304],
    [0.899, -0.332, -0.312],
  ],
  [
    [0.134, -0.109, 0.061],
    [0.267, -0.077, -0.019],
    [0.514, 0.126, -0.373],
    [0.566, 0.113, -0.432],
    [0.609, -0.14, -0.592],
    [0.641, -0.294, -0.683],
    [0.652, -0.339, -0.756],
  ],
];
function leg(s, points, front, rand) {
  const palette = gradient(
    0x151618,
    0x281f18,
    0x43332a,
    0x87725e,
    0xcbbb9d,
    0xe6e1d4,
  );
  const widths = front
    ? [0.037, 0.069, 0.062, 0.054, 0.047, 0.034, 0.017]
    : [0.034, 0.05, 0.058, 0.044, 0.032, 0.024, 0.012];
  for (let k = 0; k < 6; k++) {
    const a = new T.Vector3(...points[k]),
      b = new T.Vector3(...points[k + 1]);
    const w = widths[k],
      r = widths[k + 1];
    const mid = a.clone().lerp(b, 0.54);
    mid.y += 0.018;
    const band = k === 1 || k === 4 ? 0.75 : 0.243;
    const color = (u, v) => {
      const stripe =
        ease(band - 0.08, band + 0.031, v) *
        ease(band + 0.228, band + 0.096, v);
      const fleck =
        0.137 * Math.sin(9 * u + 7 * v) + 0.094 * Math.cos(23 * u + 12 * v);
      const dry = rand() * 0.16;
      return palette(
        0.206 +
          fleck +
          dry +
          0.564 * stripe +
          (k === 5 ? 0.142 : 0) -
          (front ? 0.126 : 0),
      );
    };
    s.tube(
      [points[k], mid.toArray(), points[k + 1]],
      [w * 0.87, w * 1.082, r * 0.953, r * 0.784],
      color,
      { sides: 13, steps: k === 1 || k === 3 ? 15 : 7 },
    );
    s.ball(
      points[k],
      [w * 0.931, w * 0.871, w * 0.93],
      0x241d19,
      [0, 0, 0],
      10,
      7,
    );
    for (let j = 0; j < (k === 1 || k === 3 ? 11 : 3); j++) {
      const v = rand() * 0.86 + 0.08;
      const o = a.clone().lerp(b, v);
      const d = o.clone().lerp(b, 0.168);
      d.y += w * (rand() - 0.426) * 3.58;
      d.z += w * (rand() - 0.497) * 3.712;
      d.x += Math.sign(a.x) * w * 1.527;
      s.tube([o.toArray(), d.toArray()], [0.00159, 0], 0x1d1410, {
        steps: 2,
        sides: 4,
      });
    }
  }
}
function sockets(s, glass, sign) {
  const spheres = [
    [0.101, 0.128, 0.534, 0.078],
    [0.232, 0.129, 0.471, 0.047],
    [0.256, 0.154, 0.322, 0.023],
    [0.248, 0.141, 0.178, 0.031],
  ];
  for (const [x, y, z, r] of spheres) {
    const angle = Math.atan2(x, z - 0.277);
    const v = [sign * x, y, z];
    s.ball(
      v,
      [r * 1.216, r * 1.229, r * 1.058],
      0x4c3a2b,
      [0, angle * sign, 0],
      18,
      12,
    );
    glass.ball(
      [
        sign * (x + 0.152 * r * Math.sin(angle)),
        y + 0.145 * r,
        z + 0.269 * r * Math.cos(angle),
      ],
      [r * 1.034, r, r * 1.12],
      0x110e0d,
      [0, angle * sign, 0],
      26,
      18,
    );
  }
}
export function spider(source) {
  const s = sculpt(),
    glass = sculpt();
  const rand = randomStream(8276);
  const palette = gradient(
    0x121418,
    0x211c1c,
    0x3e3024,
    0x605445,
    0xa8997b,
    0xe7e2cd,
    0xfffaeb,
  );
  s.ball(
    [0, 0.034, -0.392],
    [0.337, 0.281, 0.439],
    (u, v, p) => {
      const { x, y, z } = p;
      const q =
        z +
        0.109 * Math.cos(x * 7.7) +
        0.032 * Math.sin(24 * x) +
        0.014 * Math.cos(y * 33 + x * 14);
      const stripes = Math.cos(q * 29);
      let grey = 0.094 + 0.071 * rand() + 0.108 * Math.cos(x * 16);
      grey +=
        0.689 *
        ease(0.127, 0.643, stripes) *
        ease(-0.064, 0.126, y) *
        ease(0.061, 0.191, Math.abs(x));
      grey += 0.62 * ease(-0.219, -0.087, z) * ease(-0.054, 0.191, y);
      grey += 0.096 * rand();
      return palette(grey);
    },
    [-0.17, 0, 0],
    77,
    71,
  );
  s.ball([0, -0.074, 0.039], [0.213, 0.146, 0.19], 0x191714);
  s.ball(
    [0, 0.021, 0.261],
    [0.318, 0.261, 0.337],
    (u, v, p) => {
      const { x, y, z } = p;
      const ring =
        ease(0.046, 0.124, y) *
        ease(0.168, 0.247, Math.abs(x)) *
        ease(0.391, 0.178, z);
      const cap =
        ease(0.116, 0.239, y) *
        ease(0.249, 0.149, z) *
        ease(0.15, 0.239, Math.abs(x));
      const beard = ease(0.16, 0.021, y) * ease(0.347, 0.496, z);
      return palette(
        0.109 + 0.71 * ring + 0.197 * cap + 0.838 * beard + 0.165 * rand(),
      );
    },
    [-0.03, 0, 0],
    73,
    62,
  );
  // The forward-facing brow is broad, with a pale rim above each lens.
  for (const sign of [-1, 1]) {
    const mirror = (pts) => mirrored(sign, pts);
    s.ball(
      [sign * 0.092, 0.073, 0.431],
      [0.189, 0.177, 0.14],
      (u, v, p) =>
        palette(0.071 + 0.89 * ease(0.112, 0.042, p.y) + 0.123 * rand()),
      [0, 0.21 * sign, 0],
      28,
      21,
    );
    sockets(s, glass, sign);
    s.tube(
      mirror([
        [0.028, 0.213, 0.537],
        [0.095, 0.232, 0.528],
        [0.165, 0.228, 0.493],
        [0.219, 0.193, 0.455],
        [0.261, 0.153, 0.406],
      ]),
      [0.006, 0.009, 0.011, 0.007, 0.001],
      (u, v) => palette(0.613 + 0.254 * rand()),
      { sides: 9, steps: 24 },
    );
    for (let i = 0; i < 4; i++) leg(s, mirror(offsets[i]), i === 0, rand);
    // Chelicerae and shorter, pale pedipalps are independent of the four leg pairs.
    s.ball(
      [sign * 0.065, -0.047, 0.541],
      [0.064, 0.124, 0.082],
      (u, v) => palette(0.067 + 0.27 * v),
      [0.018, 0.377 * sign, 0],
    );
    s.tube(
      mirror([
        [0.093, -0.126, 0.567],
        [0.076, -0.182, 0.581],
        [0.028, -0.199, 0.566],
      ]),
      [0.021, 0.014, 0],
      0x241712,
    );
    s.tube(
      mirror([
        [0.182, -0.071, 0.392],
        [0.217, -0.068, 0.514],
        [0.178, -0.103, 0.594],
        [0.124, -0.127, 0.629],
      ]),
      [0.034, 0.047, 0.044, 0.028],
      (u, v) => palette(0.438 + 0.381 * v + 0.107 * rand()),
      { sides: 13, steps: 19 },
    );
    s.ball([sign * 0.127, -0.127, 0.628], [0.041, 0.051, 0.056], 0xc6b69b);
    s.ball([sign * 0.04, -0.025, -0.811], [0.032, 0.039, 0.068], 0x241f18);
  }
  replaceDonor(source, s, { roughness: 0.689 });
  const r = rig((x, y, z, w, i) => {
    const side = Math.abs(x);
    w[i] = ease(-0.041, 0.175, z) * ease(0.439, 0.237, side);
    const probe = ease(0.379, 0.726, z) * ease(0.316, 0.508, side);
    const palm =
      ease(0.489, 0.631, z) * ease(0.032, -0.062, y) * ease(0.276, 0.189, side);
    w[i + 1] = x < 0 ? probe + palm : 0;
    w[i + 2] = x >= 0 ? probe + palm : 0;
    w[i + 3] = ease(0.083, -0.264, z) * ease(0.501, 0.337, side);
  }, "salticid");
  r.bind(source);
  const eyes = glass.mesh({
    roughness: 0.157,
    metalness: 0.189,
    envMapIntensity: 1.027,
  });
  eyes.name = "FourEyePairs";
  eyes.castShadow = false;
  r.bind(eyes, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
     vec3 k=normalize(vec3(-.337,.526,1.));
     vec3 studio=normalize(vec3(.376,.27,1.));
     float catchlight=pow(max(0.,dot(k,normal)),186.);
     float sweep=pow(max(0.,dot(studio,normal)),71.);
     outgoingLight+=vec3(.959,.99,1.)*(catchlight*1.939+sweep*.313);
     #include <opaque_fragment>
   `,
    );
  });
  source.add(eyes);
  function comb({ x, y, z }, direction) {
    const side = Math.abs(x);
    const bare =
      ease(0.367, 0.529, z) * ease(0.316, 0.247, side) * ease(-0.042, 0.076, y);
    if (bare > 0.71 && y < 0.184 && y > 0.064) return 0;
    if (
      side > 0.214 &&
      side < 0.286 &&
      y > 0.106 &&
      y < 0.176 &&
      z > 0.141 &&
      z < 0.36
    )
      return 0.007;
    const legs = ease(0.274, 0.444, side);
    const palp =
      ease(0.428, 0.584, z) * ease(0.048, -0.073, y) * ease(0.328, 0.206, side);
    direction.set(
      x * 1.416,
      -0.476 - 0.785 * legs,
      -1 + legs * (z > 0 ? 1.896 : 0.13) + 1.55 * palp,
    );
    return (
      (0.032 + 0.016 * palp - 0.015 * legs) *
      ease(-0.334, -0.201, y) *
      (1 - 0.59 * bare)
    );
  }
  const spec = { r, comb, count: 115000, length: 0.038, width: 0.000947 };
  fibres(source, "jumping-spider", spec, { glsl: "", extra() {} });
  const glance = attention("salticus", 1.429, true),
    head = [0, 0.011, 0.115],
    tail = [0, -0.011, -0.107];
  const a = [-0.219, -0.131, 0.326],
    b = [0.219, -0.131, 0.326];
  spec.tick = (time) => {
    const look = glance(time);
    const crouch = bell(time - 0.627, 4.538, 0.721);
    const breath = Math.sin(time * 5.4) * 0.009;
    r.set(
      0,
      head,
      0.121 * look.y - 0.096 * crouch,
      0.258 * look.x,
      0.113 * look.z,
      0,
      breath - 0.044 * crouch,
      0.026 * crouch,
    );
    r.set(
      3,
      tail,
      0.037 * Math.cos(time * 3.411),
      0.028 * look.x,
      0,
      0,
      -0.033 * crouch + breath,
      0,
    );
    for (const sign of [-1, 1]) {
      const lift = bell(time + sign * 0.18 - 1.583, 4.591, 0.443);
      const pulse = bell(time + sign * 0.161, 2.284, 0.534);
      r.set(
        sign < 0 ? 1 : 2,
        sign < 0 ? a : b,
        -0.203 * lift - 0.076 * pulse,
        -0.078 * sign * pulse,
        0,
        0,
        0.009 * lift,
        0.014 * pulse,
      );
    }
  };
  return spec;
}
