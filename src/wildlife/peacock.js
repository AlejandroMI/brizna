import * as T from "three";
import { randomStream, bell } from "./motion";
import { sculpt, gradient, replaceDonor } from "./sculpt";

// A train feather with a pale rachis, separate hooked barbs and a layered
// ocellus. Only this local brush is rasterised, no external art or downloads.
function ocellus() {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 1536;
  const c = canvas.getContext("2d"),
    rand = randomStream(786);
  c.translate(120, 0);
  const strand = (x, y, w, v, color, thick) => {
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(
      x + w * 0.61,
      y - v * 0.203,
      x + w * 0.924,
      y - v * 0.556,
      x + w,
      y - v,
    );
    c.lineWidth = thick;
    c.strokeStyle = color;
    c.stroke();
  };
  const palette = [
    "#465538",
    "#4a6f45",
    "#2a604d",
    "#263e31",
    "#91885f",
    "#245f55",
    "#398168",
    "#193f34",
  ];
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 381; j++) {
      const y = 129 + 4.44 * j,
        span = sign * (89 + 29 * rand()) * Math.min(1, (y + 136) / 333);
      const v = 76 + rand() * 106;
      const color = palette[Math.floor(rand() * palette.length)];
      strand(0, y, span, v, color, 1.04 + rand() * 2.13);
      if (rand() > 0.741)
        strand(0, y + 1, span * 0.913, v * 0.916, "#77957b", 1.19);
    }
  }
  c.beginPath();
  c.moveTo(-2, 1536);
  c.lineTo(-0.77, 131);
  c.lineTo(0.79, 131);
  c.lineTo(3.37, 1536);
  c.fillStyle = "#cead73";
  c.fill();
  c.save();
  c.translate(0, 164);
  c.scale(0.772, 0.625);
  c.translate(0, -153);
  const petals = [
    [81, 108, 148, "#49714b", "#374d30"],
    [73, 96, 151, "#2fa29a", "#146042"],
    [68, 91, 151, "#d1a153", "#764a26"],
    [60, 83, 151, "#e3bc69", "#a87532"],
    [53, 71, 157, "#237046", "#406337"],
    [47, 59, 157, "#24bbd1", "#08888d"],
    [36, 49, 163, "#2055ad", "#102e77"],
    [28, 38, 166, "#101943", "#060d28"],
  ];
  for (const [w, h, cy, a, b] of petals) {
    const paint = c.createLinearGradient(-w, cy, w * 0.73, cy + 21);
    paint.addColorStop(0, b);
    paint.addColorStop(0.51, a);
    paint.addColorStop(1, b);
    c.fillStyle = paint;
    c.beginPath();
    for (let i = 0; i < 120; i++) {
      const t = (i * Math.PI) / 60,
        s = Math.sin(t),
        x = w * Math.cos(t) * (1 + 0.173 * s);
      let y = cy + h * s;
      if (w < 37)
        y -=
          Math.max(0, 1 - (Math.abs(x) / w) * 2.7) * Math.max(0, s) * h * 0.446;
      c.lineTo(x + 0.857 * rand(), y);
    }
    c.closePath();
    c.fill();
  }
  for (const sign of [-1, 1])
    for (let i = 0; i < 113; i++) {
      const y = 98 + rand() * 197;
      strand(
        0,
        y,
        sign * (42 + rand() * 31),
        90 + rand() * 27,
        rand() < 0.52 ? "rgba(255,232,158,.19)" : "rgba(0,14,35,.29)",
        0.726 + rand() * 0.677,
      );
    }
  c.restore();
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function train(source) {
  const rand = randomStream(906);
  const p = [],
    uv = [],
    seed = [],
    idx = [];
  for (let row = 0; row < 9; row++) {
    const size = 1 - 0.088 * row,
      number = 25 - row * 2;
    for (let f = 0; f < number; f++) {
      const a =
        ((f + (row % 2) * 0.24) / (number - 1) - 0.5) * 3.649 +
        (rand() - 0.5) * 0.044;
      const length = size + 0.083 * rand() - 0.034;
      const angle = a + 0.041 * Math.sin(a * 2);
      const ox = Math.sin(angle),
        oy = Math.cos(angle);
      const width = 0.094 + 0.031 * rand(),
        bend = (rand() - 0.5) * 0.134;
      const random = rand();
      const steps = 20,
        cols = 4;
      for (let j = 0; j <= steps; j++)
        for (let i = 0; i <= cols; i++) {
          const t = j / steps,
            u = i / cols,
            d = 2 * u - 1;
          const ss = t * length;
          const lateral = width * d * (0.53 + 0.47 * t) + bend * t * (1 - t);
          const x = 1.276 * ss * ox + lateral * oy;
          const y = -0.369 + 1.377 * ss * oy - lateral * ox;
          const z =
            -0.034 -
            0.18 * ss -
            0.203 * ss * ss +
            0.259 * x * x +
            0.012 * row * t +
            0.025 * Math.sin(a * 7.9 + row) * t +
            0.013 * (1 - d * d) +
            0.029 * random * t;
          p.push(x, y, z);
          // The shorter inner plumes keep an undistorted eye.
          uv.push(u, 1 - Math.min(0.994, length) * (1 - t));
          seed.push(random, t, a, row / 7);
          const k = p.length / 3 - 1;
          if (j && i)
            idx.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
        }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("feather", new T.Float32BufferAttribute(seed, 4));
  g.setIndex(idx);
  const texture = ocellus(),
    flare = { value: 0 },
    clock = { value: 0 };
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    alphaToCoverage: true,
    uniforms: { brush: { value: texture }, flare, clock },
    vertexShader: `
    varying vec2 brushCoord;
    attribute vec4 feather;
    varying vec2 sheen;
    uniform float flare, clock;
    void main(){
      float seed=feather.x,t=feather.y,angle=feather.z;
      float c=cos(angle),s=sin(angle);
      vec3 p=position;
      float breeze=.007*sin(clock*1.35+angle*2.1+t*.83);
      float vibrate=.0091*flare*sin(38.*clock+13.*seed+t*7.8);
      float flutter=breeze*t+vibrate*t*(1.-smoothstep(.72,.97,t));
      p.xy+=vec2(c,-s)*flutter;
      p.z+=.017*sin(2.4*clock+angle)*t+.038*flare*t;
      p.x*=1.+.017*flare;
      vec3 n=normalize(normalMatrix*vec3(.11*cos(9.*angle+seed*3.)-.38*p.x,.14*p.y,1.));
      float fresnel=1.-abs(n.z);
      sheen=vec2(.789+.379*seed-.142*feather.w+.273*n.y,fresnel);
      brushCoord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
   `,
    fragmentShader: `
    varying vec2 brushCoord;
    varying vec2 sheen;
    uniform sampler2D brush;
    void main(){
      vec4 texel=texture2D(brush,brushCoord);
      if(texel.a<.228)discard;
      vec3 color=texel.rgb;
      float angle=sin(7.*sheen.y+sheen.x*3.23);
      color*=vec3(1.+.133*angle,1.18-.213*angle,1.242+.201*angle);
      color*=sheen.x*(.709+.284*brushCoord.y);
      if(!gl_FrontFacing){
        float luminance=dot(color,vec3(.26,.64,.1));
        color=mix(color,vec3(1.48,1.09,.472)*luminance,.78);
        color+=vec3(.47,.35,.19)*(1.-smoothstep(.002,.021,abs(brushCoord.x-.5)));
      }
      gl_FragColor=vec4(color,smoothstep(.22,.563,texel.a));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
   `,
  });
  mat.addEventListener("dispose", () => texture.dispose());
  const m = new T.Mesh(g, mat);
  m.name = "IridescentTrain";
  m.frustumCulled = false;
  m.userData.noShadow = true;
  source.add(m);
  return (time) => {
    clock.value = time;
    flare.value =
      bell(time - 0.862, 5.291, 1.158) +
      0.48 * bell(time - 1.947, 5.291, 0.443);
  };
}
export function peacock(source, spec) {
  const s = sculpt(),
    rand = randomStream(83719);
  const neck = gradient(0x051338, 0x092a77, 0x0c3a9c, 0x075994, 0x14477c);
  const body = gradient(0x101421, 0x182634, 0x124b58, 0x2a725c, 0x636e39);
  const crest = gradient(0x21353f, 0x0885ab, 0x125886);
  s.tube(
    [
      [0, -0.369, -0.422],
      [0, -0.405, -0.213],
      [0, -0.461, 0.029],
      [0, -0.459, 0.185],
      [0, -0.441, 0.248],
    ],
    [0, 0.117, 0.161, 0.129, 0.054],
    (u, v, p) =>
      body(0.34 + 0.35 * Math.cos(u * 6.28)).multiplyScalar(
        0.744 + 0.25 * rand(),
      ),
    { sides: 41, steps: 37, flatten: 0.831 },
  );
  s.tube(
    [
      [0, -0.5, 0.063],
      [0, -0.473, 0.177],
      [0, -0.379, 0.247],
      [0, -0.245, 0.26],
      [0, -0.166, 0.238],
      [0, -0.124, 0.25],
    ],
    [0.116, 0.132, 0.087, 0.055, 0.041, 0.039],
    (u, v) => {
      const bands = Math.cos(v * 122 + 2.9 * Math.sin(13 * u * Math.PI));
      return neck(v).multiplyScalar(0.921 + 0.136 * bands + 0.092 * rand());
    },
    { sides: 54, steps: 74 },
  );
  s.ball(
    [0, -0.115, 0.257],
    [0.058, 0.048, 0.083],
    (u, v) => neck(0.46 + v * 0.45),
    [0, 0, 0],
    36,
    26,
  );
  for (let sign of [-1, 1]) {
    s.ball(
      [sign * 0.051, -0.114, 0.27],
      [0.009, 0.034, 0.027],
      0xe8e5d6,
      [0.413, 0, 0],
    );
    s.ball(
      [sign * 0.056, -0.113, 0.282],
      [0.004, 0.012, 0.042],
      0x121921,
      [-0.04, 0, 0],
    );
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      s.tube(
        [
          [sign * 0.117, -0.499, 0.127],
          [sign * 0.164, -0.506 + 0.071 * t, -0.029],
          [sign * 0.149, -0.511 + 0.127 * t, -0.254],
          [sign * 0.091, -0.469 + 0.155 * t, -0.414 - 0.049 * t],
        ],
        [0.013, 0.032, 0.025, 0.002],
        (u, v) =>
          new T.Color(0xb46731).multiplyScalar(
            0.574 + 0.26 * t + 0.1 * Math.sin(v * 91) + 0.06 * rand(),
          ),
        { axis: [0, 1, 0], flatten: 0.221, sides: 8, steps: 13 },
      );
    }
    s.ball(
      [sign * 0.122, -0.431, 0.026],
      [0.062, 0.088, 0.192],
      (u, v) => {
        const check = Math.sin(
          75 * v + 3.1 * Math.cos(21 * u) + 0.781 * Math.sin(45 * u),
        );
        return new T.Color(check > 0.33 ? 0xd4c59d : 0x372d29).multiplyScalar(
          0.581 + 0.471 * rand(),
        );
      },
      [0.363, 0, 0],
      61,
      42,
    );
    s.tube(
      [
        [sign * 0.071, -0.535, 0.053],
        [sign * 0.074, -0.677, 0.037],
        [sign * 0.084, -0.733, 0.051],
        [sign * 0.093, -0.873, 0.068],
      ],
      [0.037, 0.018, 0.012, 0.011],
      (u, v) =>
        new T.Color(v < 0.52 ? 0x453636 : 0x736350).multiplyScalar(
          0.716 + 0.221 * Math.cos(v * 127),
        ),
      { steps: 41 },
    );
    for (let i = -1; i <= 1; i++) {
      const dx = sign * i * 0.047;
      s.tube(
        [
          [sign * 0.093, -0.865, 0.068],
          [sign * 0.093 + dx * 0.53, -0.879, 0.14],
          [sign * 0.093 + dx, -0.884, 0.201 - 0.024 * Math.abs(i)],
        ],
        [0.011, 0.008, 0],
        0x655642,
        { sides: 7, steps: 7 },
      );
    }
    s.tube(
      [
        [sign * 0.093, -0.865, 0.068],
        [sign * 0.098, -0.875, 0.037],
        [sign * 0.089, -0.881, 0.006],
      ],
      [0.01, 0.006, 0],
      0x584c41,
    );
  }
  const scallop = gradient(0x091b1a, 0x27483a, 0x589555, 0x238462, 0x152d2b);
  for (let row = 0; row < 20; row++) {
    const t = row / 19;
    const cols = 12 - Math.floor(t * 8.97);
    for (let j = 0; j < cols; j++) {
      const x = (j - (cols - 1) / 2 + (row % 2) * 0.34) * 0.023;
      const y = -0.422 + 0.407 * t + Math.abs(x) * 0.203 + 0.009 * rand();
      const z = 0.135 - 0.167 * t - 0.229 * Math.abs(x) + 0.009 * rand();
      s.ball(
        [x, y, z],
        [0.0179, 0.028, 0.012],
        (u, v) => scallop(v).multiplyScalar(0.76 + 0.413 * rand()),
        [-0.36, x * 3.721, -x * 2.7],
        9,
        10,
      );
    }
  }
  s.tube(
    [
      [0, -0.118, 0.316],
      [0, -0.125, 0.36],
      [0, -0.131, 0.383],
      [0, -0.149, 0.398],
    ],
    [0.021, 0.014, 0.009, 0],
    (u, v) => new T.Color(v < 0.42 ? 0x5d5a58 : 0x978271),
  );
  for (let j = 0; j < 15; j++) {
    const a = j / 14 - 0.5,
      x = 0.093 * a,
      z = 0.178 + 0.053 * a;
    const tip = [x, 0.037 - 0.047 * a * a, z];
    s.tube(
      [[0, -0.088, 0.237], [x * 0.47, -0.025, z + 0.033], tip],
      [0.00169, 0.00138, 0.00123],
      0x233440,
      { sides: 5, steps: 6 },
    );
    s.ball(
      tip,
      [0.0053, 0.016, 0.0052],
      (u, v) => crest(v),
      [-0.628, 0, -a * 0.87],
      7,
      7,
    );
  }
  replaceDonor(source, s, { roughness: 0.565, metalness: 0.156 });
  spec.r.bind(source);
  const animate = train(source);
  const look = spec.tick;
  spec.eyes = [0.283, -0.111, 0.0124, 0.906, 0x482b1b];
  spec.tick = (time) => {
    look(time);
    animate(time);
  };
}
