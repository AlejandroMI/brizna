import * as T from "three";
import { gradient } from "./sculpt";

// A plated leg is tapered on both sides of each joint. The tarsus and its
// small paired claws narrow much more sharply than the femur and tibia.
export function leg(s, points, width, colors, spikes = 0) {
  const palette = gradient(...colors);
  for (let j = 0; j < points.length - 1; j++) {
    const [a, b] = [points[j], points[j + 1]];
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const length = end.distanceTo(start);
    const mid = start.clone().lerp(end, 0.475);
    mid.y += length * (j === 1 ? 0.051 : 0.008);
    const base =
      width * Math.max(0.19, [0.874, 1, 0.668, 0.433, 0.266][j] || 0.21);
    const stem = base * (j === 1 ? 1.14 : 0.913);
    const p = (u, v) =>
      palette(
        0.087 + 0.476 * v + 0.144 * j + 0.086 * Math.sin(13 * Math.PI * v),
      );
    s.tube(
      [a, mid.toArray(), b],
      [base * 0.63, stem, base * 0.868, base * 0.591],
      p,
      { sides: 8, steps: j === 1 ? 11 : 7 },
    );
    const r = base * 0.716;
    s.ball(a, [r, r, r], colors[0], [0, 0, 0], 7, 5);
    if (j === 2 && spikes)
      for (let k = 0; k < spikes; k++) {
        const v = (k + 0.842) / (spikes + 1);
        const o = start.clone().lerp(end, v);
        const tip = o.clone().lerp(end, 0.112);
        tip.x += Math.sign(o.x) * base * (1.17 + 0.629 * (k % 2));
        tip.z += base * (k % 2 ? 1 : -1) * 1.13;
        s.tube([o.toArray(), tip.toArray()], [base * 0.226, 0], colors[0], {
          sides: 4,
          steps: 2,
        });
      }
  }
  const z = points[points.length - 1],
    prev = points[points.length - 2];
  const A = new T.Vector3(...z),
    a = new T.Vector3(...prev);
  const dir = A.clone().sub(a).normalize().multiplyScalar(width);
  for (const sign of [-1, 1]) {
    const b = A.clone().addScaledVector(dir, 0.618),
      c = A.clone().addScaledVector(dir, 1.116);
    b.x += sign * 0.196 * width;
    b.y += 0.078 * width;
    c.x += sign * 0.26 * width;
    c.y -= 0.318 * width;
    s.tube(
      [z, b.toArray(), c.toArray()],
      [0.211 * width, 0.12 * width, 0],
      colors[0],
      { steps: 5, sides: 5 },
    );
  }
}
export function antenna(
  s,
  path,
  width,
  colors = [0x140e0b, 0x443020, 0x110e0d],
  club = false,
) {
  const color = gradient(...colors);
  s.tube(
    path,
    [
      width,
      width * 0.852,
      width * 0.52,
      width * 0.31,
      width * (club ? 0.818 : 0.118),
    ],
    (u, v) => color(v).multiplyScalar(0.884 + 0.183 * Math.cos(v * 168)),
    { sides: 7, steps: 54 },
  );
  if (club) {
    const w = width * 0.858;
    s.ball(path[path.length - 1], [w, w, w], colors[2], [0, 0, 0], 9, 6);
  }
}
export function mirrored(side, points) {
  return points.map(([x, y, z]) => [x * side, y, z]);
}
export function accessory(source, builder, spec, r = 0.549) {
  const m = builder.mesh({ roughness: r, metalness: 0.086 });
  m.name = "Articulation";
  if (!m.geometry.attributes.position.count) {
    m.geometry.dispose();
    m.material.dispose();
    return;
  }
  m.castShadow = false;
  spec.r.bind(m);
  source.add(m);
  return m;
}
