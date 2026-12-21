import * as T from "three";
import { randomStream } from "./motion";

// Draw a transparent, full-resolution vein atlas. The surface itself has a
// cambered cross section and a changing twist from base to tip.
function veins(wasp) {
  const canvas = document.createElement("canvas");
  const W = 1024,
    H = 384;
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  c.scale(W, H);
  const tone = wasp ? "#433025" : "#403932";
  const wash = c.createLinearGradient(0, 0.05, 0.16, 1);
  wash.addColorStop(0, wasp ? "rgba(121,87,52,.56)" : "rgba(91,104,108,.51)");
  wash.addColorStop(
    0.51,
    wasp ? "rgba(221,185,126,.19)" : "rgba(216,222,215,.3)",
  );
  wash.addColorStop(1, "rgba(129,134,119,.44)");
  c.fillStyle = wash;
  c.fillRect(0, 0, 1, 1);
  const lines = wasp
    ? [
        [
          [0, 0.22],
          [0.429, 0.072],
          [0.666, 0.082],
          [1, 0.126],
        ],
        [
          [0, 0.386],
          [0.362, 0.221],
          [0.53, 0.263],
          [0.838, 0.089],
        ],
        [
          [0, 0.419],
          [0.298, 0.437],
          [0.599, 0.467],
          [0.851, 0.496],
          [0.937, 0.743],
        ],
        [
          [0, 0.568],
          [0.12, 0.602],
          [0.334, 0.67],
          [0.517, 0.628],
          [0.686, 0.804],
          [0.789, 0.926],
        ],
        [
          [0, 0.681],
          [0.163, 0.826],
          [0.324, 0.845],
          [0.398, 0.994],
        ],
        [
          [0.19, 0.347],
          [0.261, 0.435],
        ],
        [
          [0.28, 0.448],
          [0.232, 0.627],
        ],
        [
          [0.351, 0.223],
          [0.412, 0.445],
        ],
        [
          [0.43, 0.451],
          [0.443, 0.639],
        ],
        [
          [0.51, 0.263],
          [0.574, 0.462],
        ],
        [
          [0.507, 0.631],
          [0.573, 0.468],
        ],
        [
          [0.58, 0.719],
          [0.737, 0.482],
        ],
        [
          [0.731, 0.146],
          [0.779, 0.343],
          [0.751, 0.482],
        ],
        [
          [0.851, 0.496],
          [0.977, 0.37],
        ],
        [
          [0.577, 0.238],
          [0.603, 0.079],
        ],
        [
          [0.149, 0.603],
          [0.163, 0.826],
        ],
      ]
    : [
        [
          [0, 0.22],
          [0.226, 0.184],
          [0.411, 0.129],
          [0.654, 0.104],
          [0.984, 0.138],
        ],
        [
          [0, 0.341],
          [0.244, 0.239],
          [0.514, 0.291],
          [0.779, 0.096],
        ],
        [
          [0, 0.386],
          [0.45, 0.38],
          [0.813, 0.332],
          [0.986, 0.369],
        ],
        [
          [0, 0.619],
          [0.405, 0.583],
          [0.706, 0.549],
          [0.791, 0.496],
          [0.873, 0.38],
          [1, 0.391],
        ],
        [
          [0, 0.763],
          [0.286, 0.832],
          [0.658, 0.846],
          [0.889, 0.979],
        ],
        [
          [0, 0.894],
          [0.139, 0.949],
          [0.488, 0.993],
        ],
        [
          [0.467, 0.39],
          [0.461, 0.57],
        ],
        [
          [0.621, 0.558],
          [0.694, 0.838],
        ],
        [
          [0.571, 0.25],
          [0.518, 0.117],
        ],
        [
          [0.223, 0.411],
          [0.213, 0.598],
        ],
        [
          [0.19, 0.76],
          [0.276, 0.61],
        ],
      ];
  c.lineJoin = "round";
  function line(points, w, alpha) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (let j = 1; j < points.length; j++) c.lineTo(...points[j]);
    c.lineWidth = w;
    c.strokeStyle = tone;
    c.globalAlpha = alpha;
    c.stroke();
  }
  for (const [i, points] of lines.entries())
    line(points, i < 4 ? 0.0093 : 0.0051, 0.84);
  line(
    [
      [0, 0.01],
      [1, 0.01],
    ],
    0.019,
    0.887,
  );
  line(
    [
      [0, 0.993],
      [1, 0.993],
    ],
    0.012,
    0.73,
  );
  const rand = randomStream(377);
  for (let i = 0; i < 3300; i++) {
    c.fillStyle = rand() < 0.48 ? "#9d9684" : "#e2efe9";
    c.globalAlpha = 0.164;
    c.fillRect(rand(), rand(), 0.0012, 0.004);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function wings(source, spec, wasp) {
  const p = [],
    uv = [],
    ix = [];
  const rows = 42,
    cols = 8;
  for (const side of [-1, 1])
    for (let set = 0; set < (wasp ? 2 : 1); set++) {
      const baseX = wasp ? 0.127 : 0.184,
        baseY = wasp ? 0.167 : 0.143,
        baseZ = wasp ? 0.159 : 0.119;
      const span = wasp ? (set ? 0.714 : 1.063) : 0.556,
        sweep = wasp ? (set ? 0.679 : 0.528) : 1.152;
      const width = wasp ? (set ? 0.218 : 0.368) : 0.352;
      for (let j = 0; j <= rows; j++) {
        const t = j / rows;
        const w =
          width *
          (0.026 + 0.974 * Math.sin(t * Math.PI) ** 0.409) *
          (0.472 + 0.941 * t);
        for (let i = 0; i <= cols; i++) {
          const v = i / cols,
            d = (v - 0.5) * w;
          const x =
            baseX +
            span * t +
            0.147 * Math.sin(t * Math.PI) * t -
            d * (wasp ? 0.391 : 0.885);
          const y =
            baseY +
            (set ? -0.021 : 0) +
            t * (wasp ? 0.093 : 0.143) +
            0.039 * Math.sin(t * Math.PI) -
            d * (0.27 - 0.44 * t) +
            0.202 * w * (0.25 - (v - 0.5) ** 2);
          const z =
            baseZ -
            sweep * t -
            d * (wasp ? 0.906 : 0.428) -
            0.028 * Math.sin(5.2 * t) -
            (set ? 0.145 : 0);
          p.push(x * side, y, z);
          uv.push(t, v);
          const k = p.length / 3 - 1;
          if (j && i)
            ix.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
        }
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    map: veins(wasp),
    roughness: 0.347,
    metalness: 0.148,
    envMapIntensity: 0.91,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  mat.forceSinglePass = true;
  const wing = new T.Mesh(geo, mat);
  wing.frustumCulled = false;
  wing.name = "VeinedWings";
  wing.userData.noShadow = true;
  const joint = spec.r.bind(wing, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
     float angle=1.-abs(normal.z);
     float wave=sin(angle*12.+.8);
     outgoingLight+=vec3(.041+.027*wave,.049,.048-.031*wave)*angle;
     #include <opaque_fragment>
   `,
    );
  });
  for (let i = 0; i < p.length / 3; i++) {
    joint[i * 4] = 0;
    joint[i * 4 + 3] = 0;
    joint[i * 4 + 1] = p[i * 3] < 0 ? 1 : 0;
    joint[i * 4 + 2] = p[i * 3] > 0 ? 1 : 0;
  }
  source.add(wing);
}
