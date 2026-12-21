import * as T from "three";
import { Delaunay } from "d3-delaunay";
const V = T.Vector3,
  pi = Math.PI,
  ink = 0x201c1a;
export function specimen(id) {
  const model = new T.Group(),
    animated = [];
  let seed = 339;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function add(p, g, c, x = 0, y = 0, z = 0) {
    let m = new T.Mesh(
      g,
      c.isMaterial
        ? c
        : new T.MeshStandardMaterial({ color: c, roughness: 0.55 }),
    );
    p.add(m);
    m.position.set(x, y, z);
    return m;
  }
  function oval(p, c, x, y, z, w, h, d, r = 0) {
    let m = add(p, new T.SphereGeometry(1, 32, 24), c, x, y, z);
    m.scale.set(w, h, d);
    m.rotation.z = r;
    return m;
  }
  function vein(p, c, w, ...pts) {
    return add(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((a) => new V(...a))),
        26,
        w,
        6,
        false,
      ),
      c,
    );
  }
  function texture(fn) {
    let can = document.createElement("canvas");
    can.width = can.height = 1536;
    let c = can.getContext("2d");
    c.scale(1.536, 1.536);
    fn(c);
    let pix = c.getImageData(0, 0, 1536, 1536);
    for (let j = 0; j < pix.data.length; j += 4) {
      const d = (rnd() - 0.5) * 34;
      for (let k = 0; k < 3; k++) pix.data[j + k] += d;
    }
    c.putImageData(pix, 0, 0);
    let tex = new T.CanvasTexture(can);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  if (id === "flower") {
    vein(
      model,
      0x59712b,
      0.034,
      [0, -1.23, 0],
      [0.12, -0.36, -0.09],
      [0, 0.31, 0],
    );
    let head = new T.Group();
    model.add(head);
    head.position.y = 0.36;
    head.rotation.x = -0.5;
    for (let n = 0; n < 36; n++) {
      let petal = new T.Group();
      head.add(petal);
      petal.rotation.z = n * 2.399;
      let g = new T.PlaneGeometry(1, 1, 16, 22),
        v = g.attributes.position;
      let l = 0.59 + 0.21 * rnd(),
        rise = 0.24 * rnd() - 0.125;
      for (let j = 0; j < v.count; j++) {
        let t = v.getY(j) + 0.5,
          x = v.getX(j);
        v.setXYZ(
          j,
          0.178 * x * Math.pow(Math.sin(pi * t), 0.35),
          0.12 + l * t - 0.007 * Math.cos(x * 13) * t ** 7,
          0.1 * x * x +
            0.002 * Math.sin(x * 23) +
            rise * t -
            0.12 * Math.sin(pi * t) +
            0.104 * t * t,
        );
      }
      g.computeVertexNormals();
      add(
        petal,
        g,
        new T.MeshStandardMaterial({
          color: n % 3 ? 0xfff9ea : 0xfff6d8,
          side: T.DoubleSide,
        }),
      );
    }
    oval(head, 0xe68804, 0, 0, 0, 0.235, 0.235, 0.124);
    let centers = new T.InstancedMesh(
      new T.IcosahedronGeometry(0.014, 0),
      new T.MeshStandardMaterial(),
      470,
    );
    head.add(centers);
    for (let j = 0; j < 470; j++) {
      let r = 0.234 * Math.sqrt(j / 470),
        a = j * 2.4;
      centers.setMatrixAt(
        j,
        new T.Matrix4().makeTranslation(
          r * Math.cos(a),
          r * Math.sin(a),
          0.13 * Math.sqrt(1 - j / 470),
        ),
      );
      centers.setColorAt(j, new T.Color(j % 4 ? 0xffb400 : 0xf78501));
    }
    return { model, tick: (t) => (head.rotation.y = 0.1 * Math.sin(t)) };
  }
  const monarch = id === "butterfly",
    bumble = id === "bumble",
    bee = id === "bee" || bumble,
    dragon = id === "dragonfly";
  const teal = 0x095366,
    brass = 0xc18328,
    ivory = 0xffefd7;
  const chitin = new T.MeshStandardMaterial({
    color: dragon ? teal : ink,
    roughness: 0.26,
    metalness: 0.28,
  });
  const wings = [];
  for (let fore of [false, true]) {
    let tex = texture((c) => {
      if (monarch) {
        c.fillStyle = "#171416";
        c.fillRect(0, 0, 1000, 1000);
        const hue = c.createRadialGradient(120, 500, 40, 120, 500, 770);
        hue.addColorStop(0, "#824429");
        hue.addColorStop(0.28, "#ffb033");
        hue.addColorStop(0.65, "#fe6b13");
        hue.addColorStop(1, "#d94c0c");
        c.fillStyle = hue;
        const path = (d) => c.fill(new Path2D("M" + d + "Z"));
        if (fore) {
          path("42 549 Q220 227 748 78 Q812 61 718 111 Q225 344 42 549");
          path("48 543 Q216 350 470 256 Q521 274 402 366 Q281 433 48 543");
          path(
            "70 548 Q330 423 417 380 Q482 375 493 409 Q498 432 414 446 L68 562",
          );
          path("73 569 L449 452 Q521 483 430 506 L67 584");
          for (let j = 0; j < 4; j++)
            path(
              "" +
                (494 + j * 6) +
                " " +
                (252 + j * 57) +
                " Q750 " +
                (102 + j * 135) +
                " 759 " +
                (169 + j * 101) +
                " Q754 " +
                (202 + j * 99) +
                " " +
                (514 + j * 6) +
                " " +
                (295 + j * 61),
            );
          for (let i = 0; i < 6; i++) {
            c.save();
            c.translate(745 + i * 25, 100 + i * 70);
            c.rotate(-0.8 + i * 0.23);
            c.fillStyle = i < 3 ? "#ffc376" : "#fffad7";
            c.beginPath();
            c.ellipse(0, 0, 34, 11, 0, 0, 7);
            c.fill();
            c.restore();
          }
        } else {
          for (let i = 0; i < 8; i++) {
            c.save();
            c.translate(43, 568);
            c.rotate(0.198 * i - 0.097);
            c.scale(1 - 0.055 * i, 0.84);
            path("0 0 Q580 -59 638 2 Q665 54 583 61 Q361 72 0 0");
            c.restore();
          }
        }
        for (let j = 0; j < 26; j++) {
          let t = j / 25;
          c.fillStyle = "#ffedd2";
          for (let [x, y, r] of fore
            ? [
                [95 + t * 778, 385 - 350 * Math.sin(t * 1.41), 6],
                [884 + 75 * Math.sin(t * 3.1), 54 + 445 * t, 9],
                [851 + 77 * Math.sin(t * 3.1), 55 + 432 * t, 5],
              ]
            : [
                [
                  86 + 663 * Math.cos(t * 1.49),
                  553 + 400 * Math.sin(t * 1.48),
                  9,
                ],
                [
                  86 + 634 * Math.cos(t * 1.49),
                  550 + 381 * Math.sin(t * 1.48),
                  5,
                ],
              ]) {
            c.beginPath();
            c.ellipse(x, y, r * (0.5 + rnd()), r, 0, 0, 7);
            c.fill();
          }
        }
      } else {
        let grad = c.createLinearGradient(0, 0, 940, 0);
        grad.addColorStop(0, "#996825");
        grad.addColorStop(0.3, "#d4cda2");
        grad.addColorStop(0.7, "#bfdade");
        grad.addColorStop(1, "#e1ccac");
        c.fillStyle = grad;
        c.fillRect(0, 0, 1000, 1000);
        c.strokeStyle = "#201e1d";
        c.lineWidth = dragon ? 1.8 : 3.6;
        const network = Delaunay.from(
          Array.from({ length: dragon ? 940 : 32 }, () => [
            rnd() * 1000,
            rnd() * 1000,
          ]),
        ).voronoi([0, 0, 1000, 1000]);
        c.beginPath();
        network.render(c);
        c.stroke();
        c.lineWidth = 5;
        for (let j = 0; j < 5; j++) {
          c.beginPath();
          c.moveTo(0, 510);
          c.bezierCurveTo(
            263,
            370 + 30 * j,
            528,
            314 + 68 * j,
            1000,
            302 + 96 * j,
          );
          c.stroke();
        }
        c.fillStyle = "#53341e";
        c.fillRect(756, 284, 82, 72);
      }
    });
    let mat = new T.MeshStandardMaterial({
      map: tex,
      roughness: monarch ? 0.75 : 0.29,
      side: T.DoubleSide,
      transparent: !monarch,
      opacity: monarch ? 1 : 0.64,
      depthWrite: monarch,
    });
    const s = new T.Shape();
    s.moveTo(0, -0.1);
    if (!monarch) {
      s.bezierCurveTo(0.36, 0.34, 1.01, 0.463, 1, 0.2);
      s.bezierCurveTo(0.99, -0.151, 0.71, -0.182, 0.537, -0.176);
      s.quadraticCurveTo(0.27, fore ? -0.11 : -0.389, 0, -0.1);
    } else if (fore) {
      s.bezierCurveTo(0.143, 0.436, 0.74, 1.041, 0.891, 0.984);
      s.bezierCurveTo(1.02, 0.92, 1.034, 0.208, 0.859, -0.014);
      s.quadraticCurveTo(0.65, -0.148, 0, -0.194);
    } else {
      s.bezierCurveTo(0.483, 0.099, 0.847, 0.051, 0.747, -0.421);
      s.bezierCurveTo(0.681, -0.784, 0.242, -1.064, 0.135, -0.916);
      s.quadraticCurveTo(0.012, -0.807, 0, -0.1);
    }
    let g = new T.ExtrudeGeometry(s, {
      depth: 0.004,
      bevelEnabled: false,
      curveSegments: 60,
    });
    let uv = g.attributes.uv,
      v = g.attributes.position;
    for (let j = 0; j < v.count; j++)
      uv.setXY(j, v.getX(j), (v.getY(j) + 1) / 2);
    for (let i of [-1, 1]) {
      let pivot = new T.Group();
      model.add(pivot);
      pivot.position.set(0.03 * i, fore ? 0.184 : 0.116, fore ? 0.024 : 0);
      pivot.scale.x = i;
      let m = add(pivot, g, mat);
      m.scale.set(
        monarch ? 1.61 : dragon ? 1.63 : fore ? 1.15 : 0.86,
        monarch ? 1 : dragon ? 0.592 : 0.76,
        1,
      );
      if (!monarch)
        m.rotation.z = bee ? (fore ? 0.326 : -0.085) : fore ? 0.091 : -0.267;
      wings.push({ pivot, i, fore });
    }
  }
  // Fused micro-hairs follow the ellipsoid normal. One draw call per body part.
  function fuzz(y, w, h, d, color, count, len) {
    let buf = [];
    for (let j = 0; j < count; j++) {
      let a = 2 * pi * rnd(),
        b = Math.acos(2 * rnd() - 1);
      let u = Math.cos(a) * Math.sin(b),
        v = Math.cos(b),
        z = Math.sin(a) * Math.sin(b),
        l = len * (0.25 + 0.75 * rnd());
      let P = [w * u, y + h * v, d * z];
      buf.push(...P, P[0] + l * u, P[1] + l * (v - 0.5), P[2] + l * z);
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(buf, 3));
    model.add(
      new T.LineSegments(
        g,
        new T.LineBasicMaterial({ color, transparent: true, opacity: 0.66 }),
      ),
    );
  }
  let size = bumble ? 0.238 : bee ? 0.212 : dragon ? 0.092 : 0.069,
    hy = bee ? 0.389 : 0.278;
  oval(model, chitin, 0, 0.081, 0, size, size * 1.39, size);
  oval(model, chitin, 0, hy, 0, size * 0.883, size * 0.772, size * 0.82);
  if (bee) {
    if (bumble) {
      fuzz(0.081, size, size * 1.39, size, 0x211c13, 22000, 0.1);
      fuzz(0.219, size * 0.903, 0.077, size * 0.903, 0xf5b925, 9000, 0.084);
    } else fuzz(0.081, size, size * 1.39, size, 0xc7995b, 17000, 0.069);
    fuzz(hy, size * 0.883, size * 0.772, size * 0.82, 0x645036, 3600, 0.025);
    for (let i of [-1, 0, 1])
      oval(model, chitin, i * 0.028, 0.432, 0.158, 0.014, 0.014, 0.015);
    for (let i of [-1, 1])
      vein(
        model,
        ink,
        0.015,
        [0.077 * i, 0.502, 0.006],
        [0.057 * i, 0.58, 0.008],
        [0.006 * i, 0.597, 0.034],
      );
  }
  if (monarch) fuzz(0.081, size, size * 1.39, size, 0xa89b81, 2800, 0.016);
  for (let j = 0; j < 10; j++) {
    let w = bee
      ? (bumble ? 0.272 : 0.213) * Math.sin(0.53 + j * 0.257)
      : dragon
        ? 0.042 - 0.009 * Math.sin((pi * j) / 10)
        : 0.057 * (1 - 0.005 * j * j);
    let y = bee
      ? -0.171 - 0.061 * j
      : dragon
        ? -0.077 - 0.124 * j
        : -0.026 - 0.052 * j;
    const paint = bumble
      ? j > 6
        ? 0xfff6df
        : j === 2 || j === 3
          ? 0xffbb25
          : ink
      : bee
        ? j % 3 === 0 || j > 7
          ? ink
          : 0xae7126
        : dragon
          ? j % 2
            ? teal
            : 0x17889e
          : ink;
    oval(model, paint, 0, y, 0, w, dragon ? 0.088 : bee ? 0.074 : w * 0.496, w);
    if (bee)
      fuzz(
        y,
        w,
        bee ? 0.074 : w * 0.496,
        w,
        bumble ? paint : j % 3 === 0 ? 0x4d402b : 0xe9c384,
        bumble ? 5200 : 2300,
        bumble ? 0.061 : 0.027,
      );
    if (dragon) oval(model, ink, 0, y - 0.046, 0, w * 1.02, 0.014, w * 1.02);
    if (monarch)
      for (let i of [-1, 1])
        oval(model, ivory, i * w * 0.61, y, w * 0.784, 0.013, 0.008, 0.007);
  }
  for (let i of [-1, 1]) {
    oval(
      model,
      chitin,
      i * 0.594 * size,
      hy + 0.019,
      0.331 * size,
      size * 0.413,
      size * 0.581,
      size * 0.463,
      -0.203 * i,
    );
    if (!dragon) {
      let x = bee ? 0.36 : 0.391,
        y = bee ? 0.791 : 0.991;
      vein(
        model,
        ink,
        0.007,
        [i * 0.039, hy + 0.042, bee ? 0.134 : 0.031],
        [i * x * 0.376, y * 0.776, 0.108],
        [i * x, y, 0.079],
      );
      oval(model, ink, i * x, y, 0.079, 0.014, 0.058, 0.013, -0.6 * i);
    }
    for (let j = -1; j < 2; j++) {
      if (bee) {
        const x = i * (j === 0 ? 0.493 : 0.397),
          y = 0.038 + j * 0.242;
        const base = [i * 0.079, 0.048 + j * 0.096, -0.131],
          knee = [x * 0.68, y, -0.211],
          heel = [x * 1.117, y + j * 0.178 - 0.021, -0.327];
        vein(model, ink, 0.024, base, [x * 0.48, y * 0.875, -0.165], knee);
        vein(
          model,
          chitin,
          j === -1 ? 0.026 : 0.014,
          knee,
          [x * 0.917, y + j * 0.111, -0.263],
          heel,
        );
        vein(
          model,
          0x452a17,
          0.011,
          heel,
          [x * 1.151, y + j * 0.239 - 0.051, -0.387],
          [x * 1.13, y + j * 0.302 - 0.091, -0.408],
          [x * 1.08, y + j * 0.329 - 0.109, -0.401],
        );
        if (j === -1)
          oval(
            model,
            0x382a1b,
            x * 0.929,
            y + j * 0.12,
            -0.264,
            0.044,
            0.102,
            0.042,
            0.696 * i,
          );
        continue;
      }
      let x = i * 0.26,
        y = 0.068 + j * 0.23;
      vein(
        model,
        ink,
        bee ? 0.018 : 0.007,
        [0, 0.073 + j * 0.07, -size * 0.53],
        [x * 0.65, y, -0.15],
        [x * 1.18, y + j * 0.183, -0.31],
        [x, y + j * 0.266, -0.386],
      );
    }
    if (monarch)
      for (let j = 0; j < 8; j++)
        oval(
          model,
          ivory,
          0.034 * i,
          0.031 + 0.036 * j,
          0.059,
          0.011,
          0.014,
          0.01,
        );
  }
  return {
    model,
    tick(t) {
      for (let { pivot, i, fore } of wings)
        pivot.rotation.y =
          -i *
          ((monarch ? 0.186 : 0.094) +
            0.049 * Math.sin(2 * t) +
            (fore ? 0.05 : 0) +
            (monarch ? 0.71 : 0.21) *
              Math.pow(Math.max(0, Math.sin(t * 1.415)), 8));
    },
  };
}
