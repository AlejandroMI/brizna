import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const stems = {
  olive: [0.17, 0.23, -0.27],
  oak: [-0.2, 0.24, -0.14],
  lavender: [0.16, 0.11, -0.19],
  rosemary: [-0.42, 0.15, -0.17],
};
const V = T.Vector3,
  pi = Math.PI;
export function cutting(id) {
  const oak = id === "oak",
    olive = id === "olive",
    lav = id === "lavender";
  let seed = 82711;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pieces = [];
  function place(g, color, at = new V(), rot = new T.Euler()) {
    g.rotateX(rot.x);
    g.rotateY(rot.y);
    g.rotateZ(rot.z);
    g.translate(at.x, at.y, at.z);
    const rgb = new T.Color(color),
      colors = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      const v = 0.88 + 0.16 * rand();
      colors.push(rgb.r * v, rgb.g * v, rgb.b * v);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const flat = g.index ? g.toNonIndexed() : g;
    flat.deleteAttribute("uv");
    pieces.push(flat);
  }
  function stem(points, radius, color) {
    const line = new T.CatmullRomCurve3(points);
    place(new T.TubeGeometry(line, 18, radius, 7, false), color);
    return line;
  }
  const sphere = (p, r, c) =>
    place(new T.SphereGeometry(1, 16, 12).scale(...r), c, p);
  function blade(p, a, l, width, angle, color, petal = false) {
    const g = new T.PlaneGeometry(1, 1, 6, 24),
      pos = g.attributes.position;
    const side = new V(Math.cos(a), 0, -Math.sin(a)),
      dir = new V(Math.sin(a), 0, Math.cos(a));
    const turn = rand() - 0.5;
    function loc(t, x) {
      let shape = Math.sin(t * pi) ** (oak ? 0.55 : 0.78);
      if (oak) shape *= 1 + 0.105 * Math.cos(12 * pi * t);
      const w = width * x * shape;
      return p
        .clone()
        .addScaledVector(
          dir,
          l * t * Math.sin(angle) + width * x * x * 0.21 * shape,
        )
        .addScaledVector(side, w + turn * t * t * 0.08)
        .add(
          new V(
            0,
            l * (Math.cos(angle) * t + 0.13 * Math.sin(pi * t)) + turn * w,
            0,
          ),
        );
    }
    for (let i = 0; i < pos.count; i++) {
      const v = loc(pos.getY(i) + 0.5, pos.getX(i) * 2);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    place(g, color);
    if (petal) return;
    if (olive || oak) {
      stem([loc(0, 0), loc(0.5, 0), loc(0.91, 0)], 0.005, 0xb7af6a);
      if (oak)
        for (let k = 0; k < 4; k++)
          for (let s of [-1, 1]) {
            let t = 0.13 + k * 0.165;
            stem(
              [loc(t, 0), loc(t + 0.09, 0.48 * s), loc(t + 0.18, 0.91 * s)],
              0.0026,
              0x808546,
            );
          }
    }
  }
  if (olive || oak) {
    const branch = stem(
      [
        new V(-0.32, -1, 0),
        new V(-0.11, -0.39, 0.03),
        new V(-0.06, 0.1, 0),
        new V(0.11, 0.75, -0.1),
      ],
      0.024,
      0x624021,
    );
    for (let j = 0; j < (oak ? 6 : 8); j++) {
      const p = branch.getPointAt(0.23 + j * (oak ? 0.142 : 0.104));
      const a = (oak ? 1.35 : 1.04) + j * (oak ? 2.54 : 1.59);
      for (let k = 0; k < (oak ? 1 : 2); k++) {
        const color = (
          oak
            ? [0x304721, 0x47632c, 0x617c37]
            : [0x47603a, 0x879766, 0x536e45, 0x829065]
        )[Math.floor(rand() * (oak ? 3 : 4))];
        blade(
          p,
          a + k * pi,
          (0.62 + 0.31 * rand()) * (1 - j * 0.026),
          oak ? 0.223 : 0.085,
          0.71 + rand() * 0.65,
          color,
        );
      }
    }
    for (let i = 0; i < (oak ? 2 : 5); i++) {
      const root = branch.getPointAt(0.45 + i * 0.07),
        dir = i % 2 ? -1 : 1;
      const p = root
        .clone()
        .add(new V((0.27 + rand() * 0.17) * dir, -0.07, 0.26 + rand() * 0.11));
      stem(
        [
          root,
          root
            .clone()
            .lerp(p, 0.66)
            .add(new V(0, 0.15, 0)),
          p,
        ],
        0.013,
        0x756233,
      );
      if (oak) {
        const fruit = p.clone().add(new V(0, -0.139, 0));
        sphere(fruit, [0.134, 0.239, 0.133], i ? 0x97411c : 0xb26b24);
        sphere(p, [0.159, 0.116, 0.16], 0x835529);
        for (let k = 0; k < 58; k++) {
          let a = k * 2.4,
            y = (0.024 * k) / 10 - 0.05,
            r = Math.sqrt(1 - (y / 0.122) ** 2) * 0.154;
          sphere(
            p.clone().add(new V(r * Math.cos(a), y, r * Math.sin(a))),
            [0.022, 0.031, 0.023],
            k % 2 ? 0x986837 : 0x684021,
          );
        }
      } else {
        sphere(
          p.clone().add(new V(0, -0.13, 0)),
          [0.097, 0.157, 0.102],
          [0x2d1f2c, 0x486124, 0x84901a, 0x281527, 0x6a821c][i],
        );
      }
    }
  } else {
    for (let s of [-1, 1, 0]) {
      const h = s === 0 ? 0.73 : s < 0 ? 0.39 : 0.18;
      let line = stem(
        [
          new V(-0.14, -1.3, 0),
          new V(s * 0.13, -0.65, 0.11 * s),
          new V(0.1 + s * 0.44, h, s * 0.13),
        ],
        0.016,
        0x607041,
      );
      for (let i = 0; i < (lav ? 9 : 17); i++) {
        let t = 0.23 + i * (lav ? 0.065 : 0.046),
          p = line.getPointAt(t);
        for (let k = 0; k < 2; k++)
          blade(
            p,
            k * pi + i * 1.553,
            0.29 + rand() * 0.22,
            lav ? 0.033 : 0.024,
            0.46 + rand() * 0.74,
            rand() < 0.4 ? 0x577735 : 0x324f20,
          );
      }
      if (lav) {
        const top = line.getPointAt(1);
        sphere(top, [0.115, 0.24, 0.114], 0x341354);
        for (let i = 0; i < 64; i++) {
          let a = i * 2.4,
            y = i * 0.006 - 0.19,
            r = 0.116 * Math.sqrt(1 - (y * y) / 0.064);
          const p = top.clone().add(new V(r * Math.sin(a), y, r * Math.cos(a)));
          sphere(p, [0.035, 0.051, 0.035], i % 3 ? 0x502588 : 0x8138b5);
        }
        for (let k = 0; k < 6; k++)
          blade(
            top.clone().add(new V(0, 0.19, 0)),
            k * 1.047,
            0.25 + 0.18 * rand(),
            0.057,
            0.23 + 0.47 * rand(),
            k % 2 ? 0xb764df : 0x9940c1,
            true,
          );
      } else {
        for (let j = 0; j < 7; j++) {
          let p = line
            .getPointAt(0.44 + 0.069 * j)
            .clone()
            .add(new V(0, 0, 0.088));
          for (let k = 0; k < 5; k++)
            blade(p, k * 1.256, 0.089, 0.027, 0.88, 0x9ca5fc, true);
        }
      }
    }
  }
  const model = new T.Mesh(
    mergeGeometries(pieces),
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.57,
    }),
  );
  pieces.forEach((p) => p.dispose());
  return model;
}
