import * as T from "three";
import { attention, bell, ease, rig } from "./motion";
import { gradient, sculpt, replaceDonor } from "./sculpt";

// Trace one continuous, tapering spine. No stacked torus rings. The lowest
// coil rests on the same plane from tail to flank, while the neck rises above.
const points = [
  [0.21, -0.286, 0.086, 0.001],
  [0.524, -0.254, 0.236, 0.031],
  [0.863, -0.243, 0.146, 0.053],
  [0.961, -0.211, -0.201, 0.086],
  [0.644, -0.182, -0.453, 0.119],
  [0.021, -0.177, -0.664, 0.133],
  [-0.521, -0.166, -0.681, 0.134],
  [-0.849, -0.154, -0.336, 0.148],
  [-0.824, -0.15, 0.114, 0.152],
  [-0.46, -0.151, 0.571, 0.151],
  [0.062, -0.147, 0.602, 0.155],
  [0.624, -0.133, 0.547, 0.151],
  [0.817, -0.044, 0.247, 0.151],
  [0.758, 0.027, -0.116, 0.145],
  [0.451, 0.071, -0.502, 0.151],
  [0.026, 0.061, -0.661, 0.146],
  [-0.372, 0.036, -0.567, 0.151],
  [-0.625, 0.001, -0.164, 0.146],
  [-0.551, 0.077, 0.338, 0.136],
  [-0.11, 0.102, 0.557, 0.136],
  [0.304, 0.095, 0.346, 0.128],
  [0.464, 0.122, 0.079, 0.126],
  [0.394, 0.138, -0.239, 0.126],
  [0.001, 0.228, -0.375, 0.115],
  [-0.304, 0.268, -0.258, 0.11],
  [-0.312, 0.273, 0.022, 0.104],
  [-0.128, 0.391, 0.161, 0.099],
  [0.013, 0.528, 0.212, 0.088],
  [0.037, 0.631, 0.346, 0.087],
  [0.005, 0.668, 0.522, 0.117],
  [0, 0.39, 0.61, 0.152],
  [0, 0.389, 0.685, 0.165],
  [0, 0.377, 0.748, 0.146],
  [0, 0.354, 0.835, 0.118],
  [0, 0.348, 0.884, 0.081],
  [0, 0.343, 0.906, 0.003],
];
const origin = [0, 0.188, 0.009],
  palm = [0, 0.58, 0.417],
  tip = [0, 0.605, 0.893];
function body() {
  const s = sculpt();
  const path = new T.CatmullRomCurve3(
    points.map(([x, y, z], i) => new T.Vector3(x, i >= 30 ? y + 0.284 : y, z)),
  );
  const right = new T.Vector3(),
    up = new T.Vector3(),
    Y = new T.Vector3(0, 1, 0);
  const color = gradient(0xc9bb73, 0x9ca950, 0x578433, 0x3c682a, 0x749d3c);
  const V = (points.length - 1) * 11;
  const lengths = path.getLengths(V);
  let center, radius, height, theta, face;
  s.grid(54, V, (u, v, p, n) => {
    if (!u) {
      center = path.getPoint(v);
      const d = path.getTangent(v);
      right.crossVectors(Y, d).normalize();
      up.crossVectors(d, right).normalize();
      const t = v * (points.length - 1),
        k = Math.min(points.length - 2, Math.floor(t));
      radius = points[k][3] + (points[k + 1][3] - points[k][3]) * (t - k);
      face = ease(0.741, 0.889, v);
      height = radius * (0.919 - 0.273 * face);
      theta = lengths[Math.round(v * V)];
    }
    const a = 2 * Math.PI * u;
    const side = Math.cos(a),
      top = Math.sin(a);
    p.copy(center)
      .addScaledVector(right, side * radius)
      .addScaledVector(up, top * height);
    if (face)
      p.y +=
        0.023 *
        ease(0.812, 0.917, v) *
        ease(0.31, 0.926, Math.abs(side)) *
        ease(0.15, 0.769, top);
    p.y = Math.max(-0.304, p.y);
    n.copy(right)
      .multiplyScalar(side)
      .addScaledVector(up, (top * radius) / height);
    const dorsal = ease(-0.384, 0.41, top);
    const stripes = Math.sin(
      theta * 23.4 + 3.74 * Math.cos(a * 4) + 0.512 * Math.sin(theta * 8),
    );
    const mottled = Math.cos(theta * 53 + 3.81 * Math.sin(13 * a));
    const k =
      0.195 + 0.571 * dorsal + (0.086 * stripes + 0.137 * mottled) * (1 - face);
    const base = color(k);
    base.multiplyScalar(
      (0.813 + 0.262 * dorsal) * (0.934 + 0.166 * stripes * (1 - face)),
    );
    return base;
  });
  // Polished, pale lower labial scales and a dark seam around the jaw.
  for (const side of [-1, 1]) {
    const mouth = [
      [0.112, 0.357, 0.548],
      [0.146, 0.351, 0.612],
      [0.155, 0.346, 0.696],
      [0.144, 0.336, 0.755],
      [0.118, 0.327, 0.831],
      [0.081, 0.322, 0.884],
      [0.041, 0.322, 0.902],
      [0, 0.324, 0.908],
    ];
    const pts = mouth.map(([x, y, z]) => [
      x * side - (z < 0.615 ? 0.011 : 0),
      y + 0.284,
      z,
    ]);
    s.tube(
      pts,
      [0.001, 0.008, 0.007, 0.006, 0.005, 0.005, 0.005, 0.003],
      0x211c12,
      { sides: 7, steps: 29 },
    );
    const stripe = [
      [side * 0.083 + 0.017, 0.662, 0.463],
      [side * 0.127, 0.687, 0.557],
      [side * 0.154, 0.692, 0.636],
      [side * 0.162, 0.699, 0.705],
    ];
    s.tube(stripe, [0, 0.018, 0.014, 0.007], 0x222517, { steps: 13 });
    s.ball(
      [side * 0.073, 0.674, 0.866],
      [0.016, 0.011, 0.014],
      0x172017,
      [0.4, 0, -0.42 * side],
      10,
      8,
    );
  }
  const mesh = s.mesh();
  const uv = mesh.geometry.attributes.uv;
  for (let j = 0; j <= V; j++)
    for (let i = 0; i < 55; i++) {
      uv.setY(j * 55 + i, lengths[j]);
    }
  return mesh;
}
function pattern(shader) {
  shader.vertexShader =
    "varying vec2 scalesUV;varying vec3 restScales;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n scalesUV=uv;restScales=position;",
    );
  shader.fragmentShader =
    "varying vec2 scalesUV;varying vec3 restScales;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
     #include <color_fragment>
     float t=scalesUV.y;
     float upper=sin(6.283185*scalesUV.x);
     float mask=smoothstep(1.,1.24,t);
     vec2 grid=scalesUV*vec2(23.,31.49);
     float odd=mod(floor(grid.y),2.);
     vec2 cell=fract(grid+vec2(.5*odd,0.))-.5;
     float ridge=length(cell*vec2(1.,.844))+.211*cell.y;
     float vein=1.-smoothstep(.013,.077,abs(cell.x));
     float saddle=.25+.75*smoothstep(-.573,-.246,upper);
     float notch=smoothstep(.363,.543,ridge)*saddle;
     float falloff=1.-smoothstep(.094,.59,fwidth(grid.y)+fwidth(grid.x));
     float scaleShade=1.+falloff*(.153*vein-.527*notch+.317*cell.y);
     float black=smoothstep(.727,.981,cos(t*14.19+sin(upper*8.6+t*3.1)))*saddle;
     scaleShade*=1.-.431*black*(1.-smoothstep(.451,.628,restScales.y));
     float ventral=1.-smoothstep(-.457,-.115,upper);
     vec3 belly=vec3(.652,.599,.387)*(1.-.232*smoothstep(.32,.483,abs(cell.y)));
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*scaleShade,belly,ventral*.89),mask);
   `,
    );
}

export function snake(source) {
  const actor = body();
  replaceDonor(source, { mesh: () => actor });
  source.material.roughness = 0.55;
  const r = rig((x, y, z, j, k) => {
    const head = ease(0.374, 0.619, y) * ease(0.061, 0.347, z);
    j[k] = head;
    j[k + 1] = ease(-0.064, 0.198, y) * (1 - head);
    j[k + 2] = ease(0.853, 0.941, x) * ease(-0.142, -0.222, y);
  }, "coiled");
  r.bind(source, pattern);
  const tongue = sculpt();
  tongue.tube(
    [
      [0, 0, 0],
      [0, 0.005, 0.083],
      [0, 0.012, 0.136],
      [0, 0.011, 0.197],
    ],
    [0.012, 0.011, 0.009, 0.006],
    0x9b263c,
  );
  for (const sign of [-1, 1])
    tongue.tube(
      [
        [0, 0.011, 0.189],
        [sign * 0.013, 0.014, 0.241],
        [sign * 0.039, 0.023, 0.289],
      ],
      [0.006, 0.004, 0],
      0x501b37,
      { steps: 9, sides: 7 },
    );
  const taste = tongue.mesh({ roughness: 0.321 });
  taste.name = "ForkedTongue";
  taste.castShadow = false;
  source.add(taste);
  const glance = attention("coil", 0.811, false);
  const tail = [0.83, -0.215, -0.32];
  const transform = new T.Matrix4(),
    unit = new T.Matrix4();
  function tick(time) {
    const look = glance(time);
    const breath = Math.sin(1.742 * time + 0.119 * Math.sin(4.23 * time));
    const angle = -0.332 + 0.204 * look.x + 0.083 * Math.sin(1.23 * time);
    const nod = -0.311 + 0.126 * look.y + 0.041 * Math.sin(2.742 * time);
    r.set(0, palm, nod, angle, 0.082 * look.z, 0, 0.026 * breath, 0);
    r.set(
      1,
      origin,
      0,
      0.039 * Math.sin(1.352 * time),
      0,
      0,
      0.012 * breath,
      0,
      1 + 0.013 * breath,
      1,
      1 + 0.007 * breath,
    );
    r.set(2, tail, 0, 0.085 * Math.sin(4.041 * time), 0);
    transform.copy(r.uniform.value[0]);
    for (let j = 0; j < 16; j++) transform.elements[j] += unit.elements[j];
    taste.position.set(...tip).applyMatrix4(transform);
    const test = Math.min(
      1,
      1.496 * bell(time - 0.686, 3.719, 0.752) +
        1.081 * bell(time - 1.719, 7.438, 0.451),
    );
    taste.visible = test > 0.058;
    taste.rotation.set(
      nod + 0.138 * Math.sin(43.2 * time) + 0.164,
      angle + 0.105 * Math.cos(23.4 * time),
      0,
      "YXZ",
    );
    taste.scale.set(test ** 0.402, test ** 0.402, test);
  }
  return {
    r,
    tick,
    eyes: [0.723, 0.699, 0.042, 0.944, 0xcb9b4d],
    lateral: true,
    noBlink: true,
    pupil: 0.626,
  };
}
