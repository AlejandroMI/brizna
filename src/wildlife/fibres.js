import { faces, muzzle } from "./muzzles";
import * as T from "three";
import { rigVertex, ease, identity, randomStream } from "./motion";

// Ribbons curve once, taper to a point, and turn towards the camera. The
// underlying mesh casts the shadow, so there is no second pass per strand.
const vtx = `
 attribute vec3 root;
 attribute vec4 furNormal;
 attribute vec4 stroke;
 attribute vec2 taper;
 #ifdef PAINTED
 attribute vec3 furDye;
 #else
 uniform sampler2D wildMap;
 #endif
 uniform vec3 wildBase;
 varying vec3 energy;
 varying vec3 glaze;
 varying vec3 light;
 void main(){
   float t=taper.y;
   vec3 N=furNormal.xyz;
   vec3 D=stroke.xyz*.24;
   vec3 V=normalize(vec3(modelViewMatrix[0][2],modelViewMatrix[1][2],modelViewMatrix[2][2]));
   vec3 across=cross(V,bendWild(D,0.));
   across*=inversesqrt(max(1.e-10,dot(across,across)));
   float curve=.216+.11*furNormal.w;
   vec3 point=root+D*t+N*(curve*length(D)*t*(1.-t)+.0001);
   vec3 p=bendWild(point,1.)+across*taper.x*stroke.w*.006;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   vec3 n=normalize(normalMatrix*bendWild(N,0.));
   vec3 tangent=normalize(normalMatrix*bendWild(D,0.));
   vec3 key=normalize(vec3(-.57,.82,.59));
   vec3 halfVector=normalize(key+vec3(0.,0.,1.));
   float sun=max(0.,dot(n,key)*.82+.18);
   float rim=pow(1.-clamp(n.z,0.,1.),3.);
   float sky=.5+.5*n.y;
   float TH=dot(tangent,halfVector);
   float TL=dot(tangent,key);
   float shine=pow(max(0.,1.-TH*TH),19.);
   float bodyLight=sqrt(max(0.,1.-TL*TL));
   #ifdef PAINTED
   vec3 albedo=furDye*furDye*1.5625;
   #else
   vec3 albedo=pigmentAt(texture2D(wildMap,uv).rgb*wildBase,root);
   #endif
   vec3 bounce=vec3(.132,.129,.15)+vec3(.266,.304,.35)*sky;
   vec3 diffuse=bounce+vec3(1.,.945,.84)*sun*(.47+.35*bodyLight);
   float band=4.*t*(1.-t);
   float tip=1.-.26*smoothstep(.68,1.,t)*smoothstep(-.8,.4,furNormal.w);
   float intensity=(.64+.42*t+.157*band)*(.996+.437*furNormal.w);
   #ifdef SHORT
   intensity=(.891+.152*t)*(.992+.374*furNormal.w);
   #endif
   #ifdef PLUME
   // Reserve most of the fine down for the profile. A narrower patch on
   // face-on surfaces avoids stippling over the folded wing markings.
   float side=1.-smoothstep(.085,.49,abs(n.z));
   vec3 fly=across*taper.x*stroke.w*.006;
   gl_Position-=projectionMatrix*modelViewMatrix*vec4(fly*.896*(1.-side),0.);
   intensity=.891+.075*furNormal.w+.105*t;
   #endif
   #ifdef SPINES
   albedo=mix(albedo,vec3(.046,.025,.014),.84*band);
   albedo=mix(albedo,vec3(.784,.629,.395),.93*t*t);
   #endif
   energy=albedo;
   light=diffuse*intensity*tip;
   glaze=vec3((rim*(.026+.128*sky)+.092*shine*sun)*intensity);
 }
`;
const frag = `
 varying vec3 energy;
 varying vec3 glaze;
 varying vec3 light;
 void main(){
   vec4 diffuseColor=vec4(energy,1.);
   #include <map_fragment>
   gl_FragColor=vec4(diffuseColor.rgb*light+glaze*sqrt(diffuseColor.rgb),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`;

function dress(id, spec) {
  const [z0, y0, , ear, tail, chest, L, , stance] = spec.p;
  const ape = stance === "ape",
    hang = stance === "hang";
  const upright = ape || stance === "sit" || stance === "tall";
  const pointed = id === "rabbit" || id === "hare" || id === "lynx";
  const frost =
    id === "squirrel" || id === "wolf" || id === "fox" || id === "redpanda";
  const hooves =
    id === "cow" ||
    id === "horse" ||
    id === "zebra" ||
    id === "llama" ||
    id === "camel";
  const hedgehog = id === "hedgehog";
  return (q, d, head, tailWeight, earWeight) => {
    const { x, y, z } = q,
      side = Math.abs(x);
    const shins = ease(chest + 0.095, chest - 0.225, y);
    const rigid = z - z0;
    const face = head * ease(0.026, 0.214, rigid);
    let leg = shins;
    let h = L * (1 - 0.82 * face - 0.39 * leg) * (1 - 0.55 * earWeight);
    let flowX = x * (0.481 + head * 2.7),
      flowY =
        -0.75 - 0.58 * leg + head * ease(y0 - 0.035, y0 + 0.074, y) * 1.34;
    let flowZ = upright ? -0.42 : -1 + 0.72 * leg;
    if (hooves) {
      if (id === "horse" || id === "cow" || id === "zebra") h = 0;
      if (id === "horse" || id === "zebra" || id === "cow") {
        const mane =
          ease(0.103, 0.018, side) *
          ease(y0 - 0.26, y0 + 0.094, y) *
          ease(0.24, 0.411, z) *
          ease(0.594, 0.471, z);
        h += mane * (id === "zebra" ? 0.045 : id === "cow" ? 0 : 0.091);
        flowY += mane * (id === "zebra" ? 2.86 : -1);
        flowZ -= mane;
        if (tailWeight > 0.01) {
          h +=
            tailWeight * (id === "cow" ? 0.059 * ease(0.08, -0.42, y) : 0.08);
          flowZ *= 1 - tailWeight;
          flowY -= tailWeight * 2.7;
        }
      }
      if (shins > 0.91) h *= 0.153;
    }
    if (pointed) {
      flowY += 1.46 * earWeight;
      flowZ += 0.54 * earWeight;
    }
    if (frost && tailWeight > 0.015) {
      flowY += tailWeight * (id === "squirrel" ? 1.93 : 0.96);
      flowZ -= tailWeight * 0.56;
      h += L * 0.58 * tailWeight;
    }
    if (id === "lion") {
      const mane =
        ease(0.071, 0.376, z) * ease(0.698, 0.509, z) * ease(-0.27, -0.031, y);
      h += 0.085 * mane;
      flowY -= 0.815 * mane;
    }
    if (id === "dog" || id === "wolf" || id === "fox" || id === "lynx") {
      const ruff =
        ease(0.142, 0.398, z) *
        ease(0.643, 0.473, z) *
        ease(chest, chest + 0.18, y) *
        ease(y0 + 0.021, y0 - 0.098, y);
      h += 0.026 * ruff;
      flowY -= 1.074 * ruff;
    }
    if (ape) {
      h *=
        1 -
        ease(0.06, 0.269, rigid) *
          ease(y0 - 0.135, y0 + 0.014, y) *
          ease(0.264, 0.129, side);
      h *= ease(-0.624, -0.472, y);
    }
    if (hang) {
      flowY = -1.38;
      h = L * ease(0.693, 0.36, z) * ease(0.332, 0.087, y);
    }
    if (id === "beaver") h *= ease(-0.602, -0.47, z);
    if (
      id === "otter" ||
      id === "badger" ||
      id === "weasel" ||
      id === "monkey" ||
      id === "squirrel" ||
      id === "dog"
    )
      h *= 0.28 + 0.72 * ease(chest - 0.37, chest - 0.081, y);
    if (id === "otter") h *= 1 - 0.76 * tailWeight;
    if (id === "monkey") h *= 1 - 0.717 * tailWeight;
    if (id === "tiger" || id === "leopard" || id === "cheetah")
      h *= 0.518 - 0.37 * ease(-0.314, -0.558, y);
    if (id === "pig") h *= 0.246;
    if (id === "sealion") h *= ease(-0.429, -0.227, y) * 0.347;
    if (hedgehog) {
      h = 0.112 * ease(0.631, 0.297, z) * ease(-0.288, -0.152, y);
      flowY += 0.913;
    }
    // Keep the eye, lips, nostrils, and other painted features in focus.
    if (!hang) {
      h *= 1 - 0.96 * head * ease(0.066, 0.142, rigid) * (1 - 0.94 * earWeight);
    }
    if (id === "tiger" && y < -0.175 && z > -0.689) {
      const shin = ease(-0.175, -0.481, y);
      const toe = ease(-0.491, -0.629, y);
      h += shin * (0.0058 - 0.0054 * toe);
      flowY -= shin;
      flowZ += toe * 1.67;
      flowX = 0.32 * Math.sin((side - 0.152) * 85) * toe;
    }
    if (id === "tiger" && z > 0.386 && y > -0.12) {
      const weight = ease(0.386, 0.609, z) * ease(-0.12, 0.091, y);
      const ear =
        ease(0.135, 0.172, side) *
        ease(0.492, 0.612, y) *
        ease(0.754, 0.675, z);
      const chin = ease(0.274, 0.215, y) * ease(0.748, 0.885, z);
      const fringe = ease(0.838, 0.638, z) * ease(0.54, 0.363, y);
      const cheek =
        ease(0.133, 0.192, side) *
        ease(0.491, 0.332, y) *
        ease(0.903, 0.727, z);
      const crown = ease(0.45, 0.569, y) * ease(0.132, 0.073, side);
      const nose = ease(0.056, 0.076, side) * 0.87 + 0.13;
      const pads =
        ease(0.257, 0.294, y) *
        ease(
          0.394,
          0.329,
          y + 1.24 * side * side + 0.008 * Math.sin(x * 63 + z * 109),
        ) *
        ease(0.858, 0.932, z);
      const eye =
        ease(
          0.044,
          0.022,
          Math.hypot(
            (side - 0.078) * 0.88,
            (y - 0.457 - 0.182 * (side - 0.078)) * 1.41,
          ),
        ) * ease(0.736, 0.789, z);
      const brow =
        ease(0.012, 0.068, side) *
        ease(0.136, 0.102, side) *
        ease(0.421, 0.481, y);
      let length =
        0.011 + 0.004 * crown + 0.037 * fringe + 0.015 * cheek + 0.016 * chin;
      length *= 1 - 0.36 * brow;
      length *= 1 - pads * (1 - 0.55 * nose);
      length = length * (1 - ear) + ear * 0.022;
      length *= 1 - eye;
      h = h * (1 - weight) + length * weight;
      flowX = x * (8 - 5.35 * fringe - 3.75 * crown);
      flowY =
        -0.65 -
        1.24 * fringe -
        0.98 * cheek -
        1.3 * chin +
        ease(0.32, 0.54, y) * 1.87 +
        1.43 * ear;
      flowZ = -1.24 - 0.81 * crown + 0.14 * chin + 1.37 * ear;
    }
    if (id === "leopard" && z > 0.386 && y > -0.12) {
      const xLocal = x + 0.111,
        ax = Math.abs(xLocal);
      const weight = ease(0.386, 0.623, z) * ease(-0.12, 0.091, y);
      const pads =
        ease(0.916, 1.094, z) * ease(0.44, 0.286, y) * ease(0.244, 0.267, y);
      const eye =
        ease(
          0.051,
          0.031,
          Math.hypot(
            (ax - 0.104) * 0.93,
            (y - 0.425 - 0.154 * (ax - 0.104)) * 1.36,
          ),
        ) * ease(0.933, 1.01, z);
      const nape = ease(0.911, 0.555, z);
      const jaw = ease(0.28, 0.211, y);
      const ear =
        ease(0.112, 0.172, ax) * ease(0.482, 0.596, y) * ease(0.932, 0.871, z);
      const cheek =
        ease(0.113, 0.194, ax) * ease(0.542, 0.394, y) * ease(1.094, 0.824, z);
      const length =
        0.0094 + 0.0097 * nape + 0.013 * cheek + 0.015 * jaw + 0.005 * ear;
      h = h * (1 - weight) + length * weight * (1 - eye) * (1 - 0.937 * pads);
      flowX = xLocal * (7.2 - 5.01 * nape);
      flowY =
        -0.61 -
        0.84 * nape -
        0.74 * cheek -
        1.11 * jaw +
        ease(0.34, 0.55, y) * 1.76 +
        1.21 * ear;
      flowZ = -1.24 + 0.25 * jaw + 1.37 * ear;
    }
    d.set(flowX, flowY, flowZ);
    if (faces[id]?.eye) return muzzle(id, q, d, h);
    return h;
  };
}

// One low-discrepancy sweep through the surface by triangle area. All
// interpolants, including rig weights and UV seams, follow the donor exactly.
export function fibres(source, id, spec, ink, custom) {
  if (!spec.length) return;
  const hedgehog = id === "hedgehog";
  const comb = spec.comb || dress(id, spec);
  const src = source.geometry,
    { position, normal, uv, jointWeights } = src.attributes;
  const ix = src.index.array,
    cdf = new Float64Array(ix.length / 3);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  let area = 0;
  for (let f = 0; f < cdf.length; f++) {
    a.fromBufferAttribute(position, ix[f * 3]);
    b.fromBufferAttribute(position, ix[f * 3 + 1]);
    c.fromBufferAttribute(position, ix[f * 3 + 2]);
    const density = faces[id]?.eye
      ? 1 + 2.86 * ease(0.463, 0.738, a.z) * ease(0.135, 0.356, a.y)
      : id === "leopard"
        ? 1 + 4.41 * ease(0.413, 0.796, a.z) * ease(-0.012, 0.219, a.y)
        : id === "tiger"
          ? 1 +
            6.6 * ease(0.384, 0.72, a.z) * ease(-0.09, 0.12, a.y) +
            1.85 * ease(-0.24, -0.545, a.y)
          : 1;
    cdf[f] = area += b.sub(a).cross(c.sub(a)).length() * 0.5 * density;
  }
  if (area <= 0) return;
  const count =
    spec.count ||
    (id === "leopard"
      ? 144000
      : id === "tiger"
        ? 174000
        : hedgehog
          ? 48000
          : spec.length < 0.029
            ? 99000
            : 136000);
  const roots = new Float32Array(count * 3),
    norms = new Int8Array(count * 4),
    hair = new Int16Array(count * 4);
  const tex = new Uint16Array(count * 2),
    muscles = new Uint8Array(count * 4);
  const paint = src.attributes.color;
  const dye = paint ? new Uint8Array(count * 3) : null;
  const rand = randomStream(identity(id)),
    jitter = () => rand() - 0.5;
  const tmp = new T.Vector3(),
    q = new T.Vector3(),
    N = new T.Vector3(),
    flow = new T.Vector3();
  const { sin, cos, min, max, sqrt } = Math;
  const density = min(2.42, max(0.69, sqrt((area * 76000) / count)));
  const width = hedgehog ? 0.0044 : (spec.width || 0.00113) * density;
  const weights = jointWeights.array;
  let k = 0,
    tri = 0;
  for (let sample = 0; sample < count; sample++) {
    const target = ((sample + rand()) / count) * area;
    while (cdf[tri] <= target && tri < cdf.length - 1) tri++;
    const ia = ix[3 * tri],
      ib = ix[3 * tri + 1],
      ic = ix[3 * tri + 2];
    let u = rand(),
      v = rand();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;
    q.fromBufferAttribute(position, ia)
      .multiplyScalar(u)
      .addScaledVector(tmp.fromBufferAttribute(position, ib), v)
      .addScaledVector(tmp.fromBufferAttribute(position, ic), w);
    const { x, y, z } = q;
    const m = 4 * k;
    for (let j = 0; j < 4; j++)
      muscles[m + j] = Math.round(
        255 *
          (weights[4 * ia + j] * u +
            weights[4 * ib + j] * v +
            weights[4 * ic + j] * w),
      );
    let h = comb(
      q,
      flow,
      muscles[m] / 255,
      muscles[m + 1] / 255,
      muscles[m + 2] / 255,
    );
    if (h < (id === "tiger" ? 0.00195 : 0.0053)) continue;
    N.fromBufferAttribute(normal, ia)
      .multiplyScalar(u)
      .addScaledVector(tmp.fromBufferAttribute(normal, ib), v)
      .addScaledVector(tmp.fromBufferAttribute(normal, ic), w)
      .normalize();
    if (N.y < -0.843 && y < -0.456 && id !== "sloth") continue;
    const tuft = sin(43 * x - 23 * y + 31 * z + 0.75 * sin(55 * z + 75 * x));
    const wave = sin(37 * z + 58 * y - 13 * x + sin(103 * x + 66 * z));
    const fuzz = sin(123 * x + 71 * y - 112 * z + 1.7 * cos(28 * y + 18 * x));
    flow.addScaledVector(N, -flow.dot(N)).normalize();
    flow.x += 0.151 * wave + 0.066 * fuzz + 0.127 * jitter();
    flow.y += 0.129 * tuft + 0.153 * jitter();
    flow.z += 0.123 * wave + 0.132 * jitter();
    const guard = rand() ** 12;
    flow
      .addScaledVector(
        N,
        (hedgehog ? 0.728 : 0.289) +
          0.068 * tuft +
          0.198 * jitter() +
          0.225 * guard,
      )
      .normalize();
    h *= 0.905 + 0.093 * wave + 0.055 * fuzz + 0.341 * jitter() + 0.63 * guard;
    const regular = faces[id]?.eye
      ? 0.853 - 0.479 * ease(0.384, 0.701, z)
      : id === "leopard"
        ? 0.568 - 0.184 * ease(0.4, 0.82, z)
        : id === "tiger"
          ? 0.524 - 0.225 * ease(0.363, 0.725, z) * ease(-0.19, 0.01, y)
          : 1;
    const wide =
      width *
      regular *
      (1 + 0.582 * jitter()) *
      (0.886 + 0.114 * ease(0.004, 0.033, h));
    const shade =
      (0.097 * wave + 0.123 * fuzz + 1.671 * jitter() + 0.35 * guard) *
      (0.5 + 0.5 * ease(0.009, 0.049, h));
    q.toArray(roots, k * 3);
    norms[m] = 127 * N.x;
    norms[m + 1] = 127 * N.y;
    norms[m + 2] = 127 * N.z;
    norms[m + 3] = min(127, max(-127, shade * 126));
    flow.multiplyScalar(min(h, 0.239) * 136529).toArray(hair, m);
    hair[m + 3] = min(32767, 5461166 * wide);
    if (paint) {
      const data = paint.array;
      for (let j = 0; j < 3; j++) {
        const value =
          u * data[3 * ia + j] + v * data[3 * ib + j] + w * data[3 * ic + j];
        dye[3 * k + j] = min(255, 204 * sqrt(max(0, value)));
      }
    }
    tex[2 * k] = 65535 * (uv.getX(ia) * u + uv.getX(ib) * v + uv.getX(ic) * w);
    tex[2 * k + 1] =
      65535 * (uv.getY(ia) * u + uv.getY(ib) * v + uv.getY(ic) * w);
    k++;
  }
  if (!k) return;
  const g = new T.InstancedBufferGeometry();
  // Dummy positions at an existing donor vertex leave the rest bounds intact.
  const short = id === "tiger" || id === "leopard" || id === "cheetah";
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Float32Array.from({ length: short ? 9 : 15 }, (_, j) => roots[j % 3]),
      3,
    ),
  );
  g.setAttribute(
    "taper",
    new T.Float32BufferAttribute(
      short
        ? [-1, 0, 1, 0, 0, 1]
        : [-1, 0, 1, 0, -0.55, 0.55, 0.55, 0.55, 0, 1],
      2,
    ),
  );
  g.setIndex(short ? [0, 1, 2] : [0, 1, 2, 1, 3, 2, 2, 3, 4]);
  for (const [name, arr, size] of [
    ["root", roots, 3],
    ["furNormal", norms, 4],
    ["stroke", hair, 4],
    ["uv", tex, 2],
    ["jointWeights", muscles, 4],
  ])
    g.setAttribute(
      name,
      new T.InstancedBufferAttribute(arr, size, name !== "root"),
    );
  if (dye)
    g.setAttribute("furDye", new T.InstancedBufferAttribute(dye, 3, true));
  g.instanceCount = k;
  const mat = new T.ShaderMaterial({
    vertexShader: rigVertex + ink.glsl + vtx,
    fragmentShader: frag,
    side: T.DoubleSide,
    uniforms: {
      posesWild: spec.r.uniform,
      wildMap: { value: source.material.map },
      wildBase: { value: source.material.color },
    },
    defines: short
      ? { SHORT: 1 }
      : paint
        ? { PAINTED: 1 }
        : hedgehog
          ? { SPINES: 1 }
          : spec.bird
            ? { PLUME: 1 }
            : {},
  });
  ink.extra(mat);
  if (custom) {
    // Share the pet's measured coat. This calls the existing coat shader hook
    // before compilation so the layout is identical on the skin and the fibres.
    mat.vertexShader = mat.vertexShader.replace(
      "float t=taper.y;",
      "#include <begin_vertex>\n   float t=taper.y;",
    );
    custom(mat);
    mat.vertexShader = mat.vertexShader.replace("pet=(position-", "pet=(root-");
  }
  const overlay = new T.Mesh(g, mat);
  overlay.name = "WildFur";
  overlay.frustumCulled = false;
  overlay.userData.noShadow = true;
  source.add(overlay);
}
