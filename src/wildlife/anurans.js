import * as T from "three";
import { ease } from "./motion";
import { sculpt, gradient } from "./sculpt";

// The original frog's toes were welded to a flat scan support. Trim just
// below the ankles and tuck the cut edge into the new palms. The animal's
// belly sits above the cut and stays in the original texture.
function trim(source) {
  const g = source.geometry,
    p = g.attributes.position,
    ix = g.index.array;
  const kept = [];
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k],
      b = ix[k + 1],
      c = ix[k + 2];
    if (Math.max(p.getY(a), p.getY(b), p.getY(c)) < -0.729) continue;
    kept.push(a, b, c);
  }
  g.setIndex(kept);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > -0.688) continue;
    const x = p.getX(i),
      z = p.getZ(i),
      side = Math.sign(x);
    const v = ease(-0.688, -0.739, y) * ease(0.217, 0.336, Math.abs(x));
    p.setXYZ(
      i,
      x + (side * (z < 0 ? 0.561 : 0.488) - x) * v * 0.72,
      Math.max(-0.753, y),
      z + ((z < 0 ? -0.498 : 0.343) - z) * v * 0.65,
    );
  }
}

function feet(source, spec) {
  const s = sculpt();
  const skin = gradient(0x35551b, 0x547324, 0x738642, 0x939c6c);
  const toe = (u, v, p) =>
    skin(
      0.127 +
        0.53 * v +
        0.153 * Math.cos(u * 6.28 + 0.5) +
        0.055 * Math.sin(p.x * 134 + p.z * 76),
    );
  const palm = (u, v, p) =>
    skin(
      0.221 +
        0.112 * Math.sin(16 * p.z + 19 * p.y) +
        0.123 * Math.cos(21 * p.x - 33 * p.y) +
        0.092 * Math.sin(68 * p.z + 32 * p.x),
    );
  for (const side of [-1, 1]) {
    const mirrored = ([x, y, z]) => [x * side, y, z];
    const front = [0.463, -0.745, 0.354],
      rear = [0.566, -0.753, -0.49];
    s.ball(mirrored(front), [0.134, 0.083, 0.167], palm, [0, side * -0.557, 0]);
    s.ball(mirrored(rear), [0.117, 0.088, 0.226], palm, [0, side * 0.305, 0]);
    // Four shorter fingers and five hind toes, with broadened terminal discs.
    const fingers = [
      [
        [0.424, 0.359],
        [0.338, 0.363],
        [0.222, 0.342],
        [0.123, 0.386],
      ],
      [
        [0.405, 0.403],
        [0.306, 0.463],
        [0.182, 0.491],
        [0.103, 0.546],
      ],
      [
        [0.436, 0.407],
        [0.381, 0.538],
        [0.301, 0.637],
        [0.262, 0.761],
      ],
      [
        [0.504, 0.407],
        [0.528, 0.539],
        [0.543, 0.665],
        [0.592, 0.739],
      ],
    ];
    const toes = [
      [
        [0.561, -0.531],
        [0.509, -0.383],
        [0.455, -0.21],
        [0.46, -0.156],
      ],
      [
        [0.587, -0.547],
        [0.576, -0.313],
        [0.555, -0.141],
        [0.571, -0.01],
      ],
      [
        [0.61, -0.564],
        [0.655, -0.34],
        [0.679, -0.123],
        [0.742, 0.074],
      ],
      [
        [0.615, -0.566],
        [0.711, -0.366],
        [0.81, -0.19],
        [0.934, 0.019],
      ],
      [
        [0.635, -0.536],
        [0.754, -0.403],
        [0.876, -0.292],
        [0.971, -0.245],
      ],
    ];
    for (const set of [fingers, toes]) {
      let last;
      for (const chain of set) {
        const points = chain.map(([x, z], i) =>
          mirrored([x, [-0.744, -0.776, -0.798, -0.811][i], z]),
        );
        const wide = set === fingers ? 0.042 : 0.049;
        s.tube(
          points,
          [
            wide * 1.08,
            wide * 0.98,
            wide * 0.763,
            wide * 0.497,
            wide * 0.596,
            wide * 0.438,
          ],
          toe,
          { sides: 10, steps: 19, flatten: 0.814 },
        );
        s.ball(points[3], [0.032, 0.021, 0.039], 0x859350, [0, 0, 0], 14, 9);
        s.ball(points[2], [0.027, 0.023, 0.029], 0x758343, [0, 0, 0], 11, 7);
        if (last && set === toes) {
          const a = new T.CatmullRomCurve3(
            last.map((v) => new T.Vector3(...v)),
          );
          const b = new T.CatmullRomCurve3(
            points.map((v) => new T.Vector3(...v)),
          );
          const q = new T.Vector3();
          s.grid(7, 12, (u, v, p, n) => {
            const f = 0.07 + v * (0.73 - 0.164 * Math.sin(u * Math.PI));
            p.copy(a.getPoint(f)).lerp(b.getPoint(f, q), u);
            p.y += 0.008 * Math.sin(u * Math.PI);
            n.set(0, 1, 0.214 * v);
            return skin(0.16 + 0.51 * v);
          });
        }
        last = points;
      }
    }
  }
  const m = s.mesh({ roughness: 0.655, side: T.DoubleSide });
  m.name = "Webbing";
  spec.r.bind(m);
  source.add(m);
}

function toadBack(g) {
  const p = g.attributes.position,
    n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const ax = Math.abs(x);
    const torso = ease(0.415, -0.131, z);
    // Lower the back and raise the abdomen, leaving the feet planted.
    const hind = ease(-0.619, -0.371, y) * torso;
    const under =
      ease(0.585, 0.253, ax) * ease(-0.281, -0.68, y) * ease(0.481, 0.141, z);
    y += 0.128 * under - 0.117 * hind * 0.5 - 0.093 * ease(0.24, 0.63, y);
    x *= 1 - 0.111 * torso;
    z -= 0.077 * ease(0.21, 0.698, z) * ease(-0.234, 0.163, y);
    const skin = ease(0.505, 0.282, z) * ease(-0.605, -0.332, y);
    const bump =
      Math.sin(49 * x + 21 * z + Math.sin(34 * y)) *
      Math.cos(68 * y - 39 * z + 19 * x);
    const rough =
      skin *
      (0.018 * ease(0.29, 0.93, bump) +
        0.003 * Math.sin(91 * x - 71 * y + 43 * z));
    p.setXYZ(
      i,
      x + n.getX(i) * rough,
      y + n.getY(i) * rough,
      z + n.getZ(i) * rough,
    );
  }
}

export function anuran(source, spec, id) {
  if (id === "frog") {
    trim(source);
    feet(source, spec);
  } else toadBack(source.geometry);
  source.geometry.computeBoundingBox();
  source.geometry.computeBoundingSphere();
}
