import * as T from "three";
import { rigVertex, identity, bell } from "./motion";

// Individual eye positions measured on the original UV portraits. The first
// number is either half the separation in the front plane or the Z position
// of a lateral eye. The ellipses deliberately keep the original proportions.
const honey = 0xc17a27,
  bronze = 0x8e572b,
  brown = 0x60351b,
  deep = 0x402011;
const mammalEyes = {
  // half separation, Y, radius, aspect, iris, X offset (asymmetric poses)
  tiger: [0.078, 0.457, 0.0278, 0.592, 0xb6a957],
  leopard: [0.102, 0.426, 0.032, 0.683, 0xa9a25b, -0.113],
  cheetah: [0.094, 0.735, 0.025, 0.621, bronze, 0.118],
  lion: [0.082, 0.521, 0.024, 0.782, honey],
  wolf: [0.063, 0.427, 0.023, 0.671, honey],
  bear: [0.097, 0.302, 0.027, 0.716, brown],
  lynx: [0.091, 0.5, 0.027, 0.647, honey, 0.06],
  dog: [0.092, 0.645, 0.027, 0.858, brown],
  fox: [0.084, 0.436, 0.025, 0.729, 0xba6625],
  panda: [0.164, 0.513, 0.034, 0.834, brown],
  redpanda: [0.152, 0.219, 0.045, 0.926, deep, 0.31],
  koala: [0.186, 0.456, 0.034, 0.884, brown],
  hedgehog: [0.18, -0.171, 0.035, 0.856, deep],
  sloth: [0.107, -0.463, 0.027, 0.67, brown],
  gorilla: [0.09, 0.523, 0.024, 0.709, bronze],
  chimp: [0.084, 0.731, 0.024, 0.668, bronze],
  monkey: [0.084, 0.637, 0.024, 0.687, bronze],
  llama: [0.076, 0.705, 0.021, 0.742, brown],
  boar: [0.128, 0.33, 0.023, 0.61, brown],
  badger: [0.087, 0.162, 0.024, 0.78, brown],
  otter: [0.139, 0.424, 0.028, 0.76, brown],
  beaver: [0.177, 0.738, 0.026, 0.718, deep],
  weasel: [0.109, 0.796, 0.029, 0.794, brown, 0.144],
  pig: [0.158, 0.421, 0.024, 0.951, brown],
  sealion: [0.161, 0.731, 0.035, 0.825, deep],
};
const lateralEyes = {
  // Z, Y, radius, aspect, iris
  zebra: [0.723, 0.639, 0.026, 0.703, brown],
  horse: [0.745, 0.659, 0.024, 0.635, brown],
  cow: [0.714, 0.581, 0.026, 0.757, brown],
  marmot: [0.694, 0.744, 0.031, 0.788, deep],
  rabbit: [0.768, 0.346, 0.044, 0.931, deep],
  hare: [0.524, 0.342, 0.037, 0.975, brown],
  squirrel: [0.743, 0.18, 0.043, 0.884, deep],
  camel: [0.717, 0.767, 0.023, 0.648, brown],
  elephant: [0.618, 0.515, 0.024, 0.645, brown],
  hippo: [0.584, 0.451, 0.026, 0.845, brown],
};

const vtx =
  rigVertex +
  `
 varying vec2 disc;
 varying vec3 facing;
 void main(){
   vec3 p=bendWild(position,1.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   disc=uv;
   facing=normalMatrix*bendWild(normal,0.);
 }
`;
const frag = `
 varying vec2 disc;
 varying vec3 facing;
 uniform vec3 iris;
 uniform float pupil;
 uniform float aspect;
 uniform float slit;
 uniform float blink;
 uniform float roundness;
 void main(){
   vec2 xy=disc;
   float x=xy.x,y=xy.y;
   float angle=atan(y,x);
   float roundEye=x*x+y*y;
   float e=1.-x*x;
   float lids=mix(e,sqrt(max(e,0.)),roundness);
   float top=lids*(1.-1.61*blink)-.077;
   float bottom=-lids*(1.-.39*blink);
   float t=min(y-bottom,top-y);
   vec2 spot=vec2(x/max(.1,slit),y*min(1.,aspect+.076)*max(1.,slit));
   float r=length(spot);
   float fiber=.62+.21*sin(47.*angle+6.*r)+.14*sin(131.*angle+sin(7.*r));
   float light=(.423-.35*y)*(.63+.55*fiber);
   vec3 sclera=vec3(.012,.006,.003);
   vec3 color=mix(iris*light,sclera,smoothstep(.72,.93,length(xy)));
   color=mix(vec3(.002,.0016,.0019),color,smoothstep(pupil-.028,pupil+.024,r));
   color*=.43+.75*smoothstep(.03,.56,t);
   vec3 n=normalize(facing);
   vec3 key=normalize(vec3(-.386,.641,.91));
   vec3 H=normalize(key+vec3(0.,0.,1.));
   float soft=pow(max(0.,dot(H,n)),36.);
   float spec=pow(max(0.,dot(H,n)),146.);
   float fill=pow(max(0.,dot(normalize(vec3(.26,.26,1.)),n)),164.);
   float box=1.-smoothstep(.068,.164,length(xy-vec2(-.227,.284)));
   color+=vec3(.94,.973,1.)*(.139*soft+1.08*spec+.188*fill+.346*box+.065*max(0.,n.y));
   color=mix(sclera*.66,color,smoothstep(-.032,.048,t));
   if(t<0.)color=mix(color,iris*.15,smoothstep(.058,.339,-t));
   float rim=smoothstep(.79,1.,roundEye);
   gl_FragColor=vec4(mix(color,sclera*.39,rim),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`;

// Intersect only the visible side of the donor under the projected eye. This
// is done once, in rest space, before the studio orients and scales the model.
export function locate(mesh, side, along, y, lateral, rear = false) {
  const a = mesh.geometry.attributes.position,
    n = mesh.geometry.attributes.normal;
  const ix = mesh.geometry.index.array;
  const point = new T.Vector3(),
    normal = new T.Vector3(),
    tmp = new T.Vector3();
  const u = lateral ? (i) => a.getZ(i) : (i) => a.getX(i);
  const depth = lateral
    ? (i) => a.getX(i) * side
    : (i) => a.getZ(i) * (rear ? -1 : 1);
  let closest = -Infinity;
  for (let f = 0; f < ix.length; f += 3) {
    const i = ix[f],
      j = ix[f + 1],
      k = ix[f + 2];
    const ay = a.getY(i),
      by = a.getY(j),
      cy = a.getY(k);
    if (y < Math.min(ay, by, cy) || y > Math.max(ay, by, cy)) continue;
    const ax = u(i),
      bx = u(j),
      cx = u(k);
    if (along < Math.min(ax, bx, cx) || along > Math.max(ax, bx, cx)) continue;
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(d) < 1e-10) continue;
    const A = ((by - cy) * (along - cx) + (cx - bx) * (y - cy)) / d;
    const B = ((cy - ay) * (along - cx) + (ax - cx) * (y - cy)) / d,
      C = 1 - A - B;
    if (Math.min(A, B, C) < -0.000001) continue;
    const z = A * depth(i) + B * depth(j) + C * depth(k);
    if (z <= closest) continue;
    closest = z;
    point
      .fromBufferAttribute(a, i)
      .multiplyScalar(A)
      .addScaledVector(tmp.fromBufferAttribute(a, j), B)
      .addScaledVector(tmp.fromBufferAttribute(a, k), C);
    normal
      .fromBufferAttribute(n, i)
      .multiplyScalar(A)
      .addScaledVector(tmp.fromBufferAttribute(n, j), B)
      .addScaledVector(tmp.fromBufferAttribute(n, k), C)
      .normalize();
  }
  if (closest === -Infinity) return;
  return { point, normal };
}

export function eyes(source, id, spec) {
  const lateral = !!(lateralEyes[id] || spec.lateral);
  const data = spec.eyes || mammalEyes[id] || lateralEyes[id];
  if (!data) return;
  const [along, Y, R, aspect, color, cx = 0] = data;
  const bird = spec.bird;
  const p = [],
    n = [],
    uv = [],
    idx = [];
  for (const sign of [-1, 1]) {
    const first = sign < 0 && spec.frontLeft;
    const sideView = lateral && !first;
    const target = first
      ? spec.frontLeft
      : sideView
        ? sign > 0 && spec.farEye
          ? spec.farEye
          : along
        : cx + along * sign;
    const hit = locate(source, sign, target, Y, sideView);
    if (!hit) continue;
    const { point, normal } = hit;
    const look = new T.Vector3(
      sideView ? sign : sign * 0.31,
      0.07,
      sideView ? 0.264 : 1,
    ).normalize();
    if (normal.dot(look) < 0.25) normal.copy(look);
    else normal.lerp(look, 0.496).normalize();
    const right = new T.Vector3()
      .crossVectors(new T.Vector3(0, 1, 0), normal)
      .normalize();
    const up = new T.Vector3().crossVectors(normal, right).normalize();
    if (id === "tiger" || id === "leopard") {
      const angle = (id === "tiger" ? 0.271 : 0.167) * sign;
      right.applyAxisAngle(normal, angle);
      up.applyAxisAngle(normal, angle);
    }
    const seg = 24,
      rings = 6;
    for (let j = 0; j <= rings; j++)
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2,
          d = j / rings;
        const x = Math.cos(a) * d,
          y = Math.sin(a) * d;
        const v = point
          .clone()
          .addScaledVector(right, R * x)
          .addScaledVector(up, R * y * aspect)
          .addScaledVector(normal, R * ((bird ? 0.48 : 0.386) - 0.487 * d * d));
        const h = normal
          .clone()
          .addScaledVector(right, 1.127 * x)
          .addScaledVector(up, 1.127 * y * aspect)
          .normalize();
        const k = p.length / 3,
          m = i === seg - 1 ? k - seg + 1 : k + 1;
        if (j > 0) idx.push(k - seg, k, m, m, m - seg, k - seg);
        p.push(v.x, v.y, v.z);
        n.push(h.x, h.y, h.z);
        uv.push(x, y);
      }
  }
  if (!p.length) return;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  spec.r.prepare(geo);
  const grazer = ["horse", "cow", "llama", "zebra", "camel"].includes(id);
  const slit =
    spec.slit || (grazer ? 1.47 : id === "fox" || id === "lynx" ? 0.541 : 1);
  const pupil =
    spec.pupil ||
    (bird
      ? 0.621
      : color === deep
        ? 0.658
        : grazer
          ? 0.391
          : color === honey
            ? 0.406
            : 0.512);
  const blink = { value: 0 };
  const mat = new T.ShaderMaterial({
    vertexShader: vtx,
    fragmentShader: frag,
    uniforms: {
      posesWild: spec.r.uniform,
      iris: { value: new T.Color(color) },
      aspect: { value: aspect },
      slit: { value: slit },
      pupil: { value: pupil },
      roundness: { value: bird || spec.skin ? 0.971 : 0.364 },
      blink,
    },
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = "WildEyes";
  mesh.frustumCulled = false;
  mesh.userData.noShadow = true;
  source.add(mesh);
  const offset = (identity(id) % 243) / 100 + 0.693;
  return (time) => {
    const t = time - offset;
    blink.value = spec.noBlink
      ? 0
      : Math.min(
          1,
          bell(t, 4.729, bird ? 0.124 : 0.216) +
            bell(t - 1.42, 11.353, bird ? 0.15 : 0.249) +
            bell(t - 0.319, 14.187, 0.158),
        );
  };
}
