import * as T from "three";
import { attention, bell, ease, randomStream, rig } from "./motion";
import { sculpt, gradient, replaceDonor } from "./sculpt";

// Logarithmic growth along a tilted axis. The aperture and the spire are
// opposite ends of one continuous surface, rather than a painted spiral.
function whorl() {
  const s = sculpt(),
    rand = randomStream(581),
    tau = Math.PI * 2;
  const color = gradient(
    0x26130b,
    0x52220f,
    0x934823,
    0xb9713b,
    0xe29d56,
    0xf5c584,
  );
  const tilt = new T.Quaternion().setFromEuler(
    new T.Euler(0.12, -0.077, 0.093),
  );
  const center = new T.Vector3(-0.029, 0.064, -0.228);
  function place(a, v, p, n) {
    const growth = Math.exp(2.407 * (v - 1));
    const phase = 3.63 * tau * (v - 1) + 2.264;
    const ch = Math.cos(phase),
      sh = Math.sin(phase),
      x = Math.cos(a),
      r = Math.sin(a);
    const lip = 0.014 * ease(0.976, 0.999, v);
    const R = 0.359 * growth,
      radius = growth * 0.367 + lip;
    const width = 0.392 * growth + lip;
    const origin = 0.462 - 0.522 * growth;
    const base = R + radius * r;
    p.set(origin - width * x, base * ch, base * sh)
      .applyQuaternion(tilt)
      .add(center);
    n.set(-x, r * ch, r * sh).applyQuaternion(tilt);
  }
  const U = 97,
    V = 463;
  s.grid(U, V, (u, v, p, n) => {
    const a = tau * u;
    place(a, v, p, n);
    const line =
      0.0081 * Math.sin(74 * v + 3 * Math.sin(7 * a)) +
      0.011 * Math.sin(83 * v) +
      0.003 * rand();
    const bands = Math.cos(11 * a + line * 35 + 2.4 * Math.cos(a * 2.9));
    const arc = Math.sin(7 * a + 0.117 * Math.cos(241 * v));
    const marks = ease(0.091, 0.689, bands) * ease(-0.84, 0.079, Math.sin(a));
    const hatch = Math.sin(347 * v + 4 * Math.cos(a * 2.2));
    const lip = ease(0.996, 0.9991, v);
    return color(
      0.64 -
        0.409 * marks +
        0.084 * arc +
        0.054 * hatch +
        0.055 * rand() +
        0.236 * lip,
    );
  });
  const mouth = new T.Vector3(),
    n = new T.Vector3(),
    lip = [];
  for (let i = 0; i <= 81; i++) {
    place((i / 81) * tau, 1, mouth, n);
    lip.push(mouth.toArray());
  }
  s.tube(lip, [0.014, 0.016], 0xc69566, { sides: 7, steps: 108 });
  // The dark mantle closes the aperture against the animal's foot.
  const C = new T.Vector3();
  place(Math.PI * 0.5, 1, C, n);
  C.addScaledVector(n, -0.37);
  s.grid(72, 12, (u, v, p, n) => {
    place(u * tau, 1, p, n);
    p.lerp(C, v);
    return color(0.094 + 0.271 * (1 - v));
  });
  return s.mesh({ roughness: 0.523, side: T.DoubleSide });
}
function body() {
  const s = sculpt(),
    rand = randomStream(1643);
  const color = gradient(0x372b22, 0x71614a, 0x927951, 0xb19c78, 0xdfc79a);
  const foot = [
    [0, -0.461, -1.035],
    [-0.016, -0.461, -0.867],
    [-0.036, -0.461, -0.526],
    [-0.014, -0.461, -0.188],
    [0.004, -0.461, 0.169],
    [0.018, -0.461, 0.455],
    [0.049, -0.461, 0.694],
    [0.055, -0.461, 0.801],
  ];
  const path = new T.CatmullRomCurve3(foot.map((v) => new T.Vector3(...v)));
  s.grid(38, 99, (u, v, p, n) => {
    const x = Math.cos(u * Math.PI * 2),
      y = Math.sin(u * Math.PI * 2);
    const crest = (1 - Math.abs(y)) * 0.011 * Math.sin(v * 117 + x * 3);
    const width =
      0.288 * Math.sin(v * Math.PI) ** 0.492 * (0.915 + 0.277 * v) + crest;
    p.copy(path.getPoint(v));
    p.x += x * width;
    p.y += Math.max(-0.063, y * width * 0.508);
    n.set(x, y * 2.419, 0);
    return color(
      0.418 + 0.216 * Math.sin(v * 237 + Math.sin(17 * u)) + 0.14 * rand(),
    );
  });
  s.tube(
    [
      [0.05, -0.42, -0.788],
      [-0.015, -0.363, -0.443],
      [-0.033, -0.316, -0.119],
      [0.007, -0.312, 0.173],
      [0.044, -0.27, 0.477],
      [0.057, -0.203, 0.629],
      [0.058, -0.084, 0.716],
      [0.052, -0.119, 0.817],
    ],
    [0.061, 0.199, 0.284, 0.265, 0.196, 0.183, 0.154, 0.063],
    (u, v) =>
      color(
        0.447 + 0.143 * rand() + 0.136 * Math.cos(u * 37 + Math.sin(v * 36)),
      ),
    { sides: 49, steps: 72, flatten: 0.981 },
  );
  s.ball(
    [0.052, -0.096, 0.719],
    [0.174, 0.134, 0.159],
    (u, v) => color(0.452 + 0.176 * rand()),
    [0, 0, 0],
    34,
    22,
  );
  for (const side of [-1, 1]) {
    const at = (x, y, z) => [0.052 + x * side, y, z];
    s.tube(
      [
        at(0.087, -0.071, 0.732),
        at(0.128, 0.049, 0.759),
        at(0.201, 0.239, 0.831),
        at(0.309, 0.424, 0.934),
        at(0.359, 0.493, 0.976),
      ],
      [0.071, 0.045, 0.029, 0.024, 0.024],
      (u, v) => color(0.612 + 0.156 * rand() - 0.259 * v),
      { sides: 18, steps: 26 },
    );
    s.ball(
      at(0.36, 0.495, 0.978),
      [0.034, 0.035, 0.038],
      0x725c41,
      [0, 0, 0],
      15,
      11,
    );
    s.ball(
      at(0.367, 0.504, 1.001),
      [0.019, 0.02, 0.018],
      0x1b1510,
      [0, 0, 0],
      15,
      11,
    );
    s.tube(
      [
        at(0.108, -0.106, 0.766),
        at(0.178, -0.153, 0.852),
        at(0.248, -0.189, 0.973),
        at(0.281, -0.19, 1.012),
      ],
      [0.026, 0.02, 0.01, 0.007],
      0xa48d6d,
    );
    s.ball(
      at(0.281, -0.19, 1.012),
      [0.012, 0.013, 0.012],
      0x8c7155,
      [0, 0, 0],
      11,
      7,
    );
  }
  return s;
}
export function snail(source) {
  replaceDonor(source, body(), { roughness: 0.386 });
  const shell = whorl();
  shell.name = "Whorl";
  source.add(shell);
  shell.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 whorlUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n whorlUV=uv;",
      );
    shader.fragmentShader =
      "varying vec2 whorlUV;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
     #include <color_fragment>
     float u=whorlUV.x*6.283185,v=whorlUV.y;
     float striae=sin(2244.*v+9.*cos(2.*u)+sin(92.*u));
     float fine=.117*sin(923.*v+13.*sin(4.*u));
     diffuseColor.rgb*=1.+fine+striae*.09;
   `,
      );
  };
  const r = rig((x, y, z, w, k) => {
    const head = ease(0.329, 0.749, z) * ease(-0.461, -0.162, y);
    const stalk = ease(-0.012, 0.369, y);
    w[k] = head;
    w[k + 1] = x < 0.052 ? stalk : 0;
    w[k + 2] = x > 0.052 ? stalk : 0;
    w[k + 3] = ease(-0.316, -0.514, y);
  }, "snail");
  r.bind(source, (shader) => {
    shader.vertexShader =
      "varying vec3 foot;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n foot=position;",
      );
    shader.fragmentShader =
      "varying vec3 foot;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
     #include <color_fragment>
     vec3 q=foot*vec3(201.,245.,136.);
     float cells=sin(q.x+sin(q.z)*.78+.31*q.z)*cos(q.y+cos(q.x)*.881+q.z);
     float vein=1.-smoothstep(.043,.144,abs(cells));
     diffuseColor.rgb*=1.-vein*.268+.166*cells;
   `,
      );
  });
  const watch = attention("snail", 0.522, false);
  const neck = [0.043, -0.313, 0.461],
    left = [-0.071, -0.014, 0.735],
    right = [0.174, -0.014, 0.735],
    toe = [0, -0.491, 0.052];
  const tick = (time) => {
    const look = watch(time),
      w = time * 0.919;
    r.set(
      0,
      neck,
      0.123 * look.y + 0.049 * Math.sin(w),
      0.193 * look.x,
      0.042 * look.z,
      0,
      0.014 * Math.sin(w),
      0.023 * Math.cos(w * 1.83),
    );
    for (const side of [-1, 1]) {
      const pulse = bell(w + side * 0.541, 6.311, 1.57);
      r.set(
        side < 0 ? 1 : 2,
        side < 0 ? left : right,
        0.175 * Math.sin(2.1 * w + side * 0.84) + 0.251 * pulse,
        0.17 * Math.cos(1.47 * w + side),
        0.152 * Math.sin(1.26 * w + side),
        0,
        -0.071 * pulse,
        0,
        1,
        1 - 0.121 * pulse,
        1,
      );
    }
    r.set(
      3,
      toe,
      0,
      0,
      0,
      0,
      0,
      0.012 * Math.cos(w),
      1 + 0.021 * Math.sin(2.37 * w),
      1,
      1 + 0.019 * Math.cos(2.37 * w),
    );
    shell.rotation.z = 0.013 * Math.sin(w * 1.63);
  };
  return { r, tick };
}
