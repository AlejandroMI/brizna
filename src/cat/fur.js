import * as T from "three";

const V = T.Vector3,
  { sin, cos, abs, min, max, sqrt } = Math;
const clamp = (t) => max(0, min(1, t));
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function seeded() {
  let state = 8219;
  return () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// Each root is local to the cat, regardless of the transform of its donor mesh.
function patches(model) {
  model.updateWorldMatrix(true, true);
  const inv = model.matrixWorld.clone().invert(),
    result = [];
  const a = new V(),
    b = new V(),
    c = new V();
  let total = 0;
  const weights = {
    body: 1,
    neck: 1.04,
    head: 1.25,
    ear: 1.3,
    cheek: 1.5,
    chin: 1.31,
    leg: 1,
    paw: 1.15,
    tail: 1.16,
  };
  model.traverse((o) => {
    if (!o.isMesh) return;
    const zone = o.userData.fur || o.userData.zone;
    if (!weights[zone]) return;
    const matrix = inv.clone().multiply(o.matrixWorld);
    const attrs = o.geometry.attributes;
    const pos = attrs.position.clone().applyMatrix4(matrix);
    if (!attrs.normal) o.geometry.computeVertexNormals();
    const n = attrs.normal
      .clone()
      .applyNormalMatrix(new T.Matrix3().getNormalMatrix(matrix));
    const comb = attrs.comb?.clone().transformDirection(matrix);
    const ix =
      o.geometry.index?.array ||
      Uint32Array.from({ length: pos.count }, (_, i) => i);
    const cdf = new Float64Array(ix.length / 3);
    const paint = o.material.color || new T.Color(0xffffff);
    for (let f = 0; f < cdf.length; f++) {
      const i = ix[f * 3],
        j = ix[f * 3 + 1],
        k = ix[f * 3 + 2];
      a.fromBufferAttribute(pos, i);
      b.fromBufferAttribute(pos, j);
      c.fromBufferAttribute(pos, k);
      const area = b.sub(a).cross(c.sub(a)).length() * 0.5;
      const use =
        attrs.furLength &&
        attrs.furLength.getX(i) +
          attrs.furLength.getX(j) +
          attrs.furLength.getX(k) <
          0.01
          ? 0
          : 1;
      cdf[f] = total += weights[zone] * area * use;
    }
    result.push({
      material: o.material,
      pos,
      n,
      comb,
      zone,
      paint,
      ix,
      cdf,
      tint: attrs.color,
      mask: attrs.furLength,
      end: total,
    });
  });
  return { total, result };
}

// Shared between the coat and the donor mesh. In the seated pose the
// tail clears the right haunch and its tip sweeps forwards on the floor.
// These local masks keep the pelvis and all four paws planted.
const bodyMovement = `
 uniform vec3 gesture;
 vec3 offsetFor(vec3 p){
   float ribs = smoothstep(.49,.86,p.y)*(1.-smoothstep(1.05,1.35,p.y));
   float neck = smoothstep(.86,1.42,p.y);
   vec3 drift = ribs*gesture.x*vec3(.017*p.x, .0028, .019*p.z);
   drift.x += neck*gesture.y;
   float tail=smoothstep(.502,.629,p.x);
   float swing=smoothstep(-.491,.404,p.z)*tail;
   float flick=smoothstep(.714,1.043,p.x)*tail*smoothstep(-.07,.26,p.z);
   float curl=gesture.z;
   drift += vec3(-.038*flick, .026*swing+.083*flick, -.043*swing+.121*flick)*curl;
   return drift;
 }
`;

const earMovement = `
 uniform vec3 gesture;
 vec3 offsetFor(vec3 p){
   float amount = p.x>0. ? gesture.x : gesture.y;
   float tip=smoothstep(1.83,2.24,p.y)*smoothstep(.164,.304,abs(p.x));
   return amount*tip*vec3(sign(p.x)*.063,-.036,-.104);
 }
`;

const vertexShader = `
 attribute vec3 root;
 attribute vec4 furNormal;
 attribute vec4 stroke;
 attribute vec3 dye;
 attribute vec2 taper;
 varying vec3 energy;
 void main(){
   float t=taper.y;
   vec3 N=furNormal.xyz;
   vec3 D=stroke.xyz*.2;
   float L=length(D);
   vec3 V=normalize(vec3(modelViewMatrix[0][2],modelViewMatrix[1][2],modelViewMatrix[2][2]));
   vec3 across=cross(V,D);
   across*=inversesqrt(max(1.e-10,dot(across,across)));
   float curve=.26+.152*furNormal.w;
   vec3 p=root+offsetFor(root)+D*t+N*(curve*L*t*(1.-t)+.0001)+across*taper.x*stroke.w*.004;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   vec3 n=normalize(normalMatrix*N);
   vec3 tangent=normalize(normalMatrix*D);
   vec3 key=normalize(vec3(-.57,.82,.59));
   vec3 halfVector=normalize(key+vec3(0.,0.,1.));
   float NdL=dot(n,key);
   float sun=max(0.,NdL*.8+.2);
   float rim=pow(1.-clamp(n.z,0.,1.),3.);
   float sky=.5+.5*n.y;
   // Longitudinal glints soften as shafts approach the silhouette.
   float TH=dot(tangent,halfVector);
   float TL=dot(tangent,key);
   float shine=pow(max(0.,1.-TH*TH),12.);
   float bodyLight=sqrt(max(0.,1.-TL*TL));
   vec3 albedo=dye*dye*2.25;
   vec3 bounce=vec3(.131,.122,.115)+vec3(.164,.215,.281)*sky;
   vec3 diffuse=bounce+vec3(1.,.971,.947)*sun*(.66+.48*bodyLight);
   // Secondary, broader glint across the fibre. Pigmented black
   // guard hairs still reflect the cool window on the camera right.
   float side=max(0.,dot(n,normalize(vec3(.8,.44,-.15))));
   float glint=1.-pow(abs(dot(tangent,normalize(vec3(1.,.51,.84)))),2.);
   float darkCoat=1.-smoothstep(.008,.066,albedo.g);
   vec3 sheen=(rim*(.029+.243*sky)+.102*shine*sun)*sqrt(albedo);
   sheen+=vec3(.033,.035,.041)*(pow(max(0.,glint),6.)*.53+.47)*side*(.127+.72*darkCoat);
   sheen+=vec3(.018,.021,.027)*darkCoat*(.24+.76*shine)*sun;
   float pale=smoothstep(.35,.8,albedo.b);
   // A narrow agouti band above the base and a pigmented tip on guard hairs.
   float band=4.*t*(1.-t);
   vec3 mid=mix(vec3(1.),vec3(1.11,1.075,1.02),band*(1.-pale));
   float tip=1.-.42*smoothstep(.68,1.,t)*smoothstep(-.8,.4,furNormal.w)*(1.-pale);
   albedo*=mid*tip;
   energy=(diffuse*albedo+sheen)*(.692+.407*t+.145*band);
 }
`;
const fragmentShader = `
 varying vec3 energy;
 void main(){
   gl_FragColor=vec4(energy,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`;

export function plush(model, count = 600000, gesture = new V()) {
  const { total, result } = patches(model);
  if (!total || count < 1) return;
  const head = result.some((p) => p.zone === "ear");
  const movement = head ? earMovement : bodyMovement;
  const materials = new Set(result.map((p) => p.material));
  model.traverse((o) => {
    if (o.userData.earFringe) materials.add(o.material);
  });
  // Blend the skin lighting towards the same diffuse response as the strands.
  // This keeps short fur around the eyes and chin from looking like dark dots.
  for (const m of materials) {
    if (!m.isMeshStandardMaterial || m.flatShading) continue;
    const previous = m.onBeforeCompile;
    const key = m.customProgramCacheKey();
    m.customProgramCacheKey = () =>
      "tabbyBase-" + (head ? "head-" : "body-") + key;
    m.onBeforeCompile = (shader, renderer) => {
      previous.call(m, shader, renderer);
      shader.uniforms.gesture = { value: gesture };
      shader.vertexShader =
        movement +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n transformed += offsetFor(position);",
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
       vec3 n=normalize(vNormal);
       float sun=max(0.,dot(n,normalize(vec3(-.57,.82,.59)))*.82+.18);
       vec3 bounce=vec3(.133,.128,.116)+vec3(.158,.21,.275)*(.5+.5*n.y);
       outgoingLight=mix(outgoingLight,diffuseColor.rgb*(bounce+vec3(1.,.945,.84)*sun)*.847,.84);
       #include <opaque_fragment>
     `,
      );
    };
    m.needsUpdate = true;
  }

  count = Math.floor(count);
  // 27 bytes per sample, including the direction and taper width.
  const roots = new Float32Array(count * 3),
    norms = new Int8Array(count * 4),
    hair = new Int16Array(count * 4),
    color = new Uint8Array(count * 3);
  const rand = seeded(),
    jitter = () => rand() - 0.5;
  const tmp = new V(),
    q = new V(),
    N = new V(),
    flow = new V(),
    tone = new V();
  // Estimate sample density from the entire donor area, so grooming the head
  // separately produces the same width as grooming a complete animal.
  const widen = Math.min(2.45, Math.max(0.69, sqrt((total * 73000) / count)));
  let k = 0,
    s = 0,
    tri = 0;
  // Stratified sampling by area gives uniform coverage across triangle seams.
  for (let h = 0; h < count; h++) {
    const target = total * ((h + rand()) / count);
    while (result[s].end <= target && s < result.length - 1) {
      tri = 0;
      s++;
    }
    const { pos, n, comb, zone, paint, ix, cdf, tint, mask } = result[s];
    while (cdf[tri] <= target && tri < cdf.length - 1) tri++;
    const a = ix[3 * tri],
      b = ix[3 * tri + 1],
      c = ix[3 * tri + 2];
    let u = rand(),
      v = rand();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;
    const amount = mask
      ? max(0, mask.getX(a) * u + mask.getX(b) * v + mask.getX(c) * w)
      : 1;
    if (amount < 0.07 || (zone === "ear" && amount < 0.17)) continue;
    q.fromBufferAttribute(pos, a)
      .multiplyScalar(u)
      .addScaledVector(tmp.fromBufferAttribute(pos, b), v)
      .addScaledVector(tmp.fromBufferAttribute(pos, c), w);
    N.fromBufferAttribute(n, a)
      .multiplyScalar(u)
      .addScaledVector(tmp.fromBufferAttribute(n, b), v)
      .addScaledVector(tmp.fromBufferAttribute(n, c), w)
      .normalize();
    if (tint)
      tone
        .fromBufferAttribute(tint, a)
        .multiplyScalar(u)
        .addScaledVector(tmp.fromBufferAttribute(tint, b), v)
        .addScaledVector(tmp.fromBufferAttribute(tint, c), w);
    else tone.set(1, 1, 1);
    tone.x *= paint.r;
    tone.y *= paint.g;
    tone.z *= paint.b;
    const { x, y, z } = q,
      side = abs(x),
      sign = Math.sign(x);
    const bib =
      smooth(0.19, 0.46, z) * smooth(0.58, 0.87, y) * smooth(1.34, 1.1, y);
    const near = smooth(0.54, 0.736, z);
    let L = 0.037 + 0.015 * bib - 0.018 * smooth(0.63, 0.28, y);
    flow.set(0.32 * x, -1, -0.35 + 0.3 * bib);
    if (zone === "head") {
      const brow = smooth(1.51, 1.69, y + 0.06 * side);
      flow.set(
        sign * smooth(0, 0.24, side) * 1.23,
        -0.475 + 1.54 * brow,
        -0.92,
      );
      const jaw = smooth(1.525, 1.33, y) * smooth(0.16, 0.315, side);
      const nape = smooth(1.54, 1.35, y) * smooth(0.44, 0.185, z);
      L =
        0.042 -
        0.008 * near +
        0.009 * smooth(0.23, 0.44, side) * (1 - brow) +
        0.02 * jaw +
        0.034 * nape;
      flow.y -= 0.46 * jaw + 0.89 * nape;
      flow.x *= 1 - 0.55 * nape;
    } else if (zone === "cheek" || zone === "chin") {
      L = zone === "chin" ? 0.026 : 0.029;
      flow.set(x * 5, -0.35, -0.68);
    } else if (zone === "ear") {
      L = 0.024;
      flow.set(sign * 0.21, 0.98, -0.28);
    } else if (zone === "tail") {
      L = 0.05;
      flow.set(-1, -0.08, 0.46);
    } else if (zone === "paw") {
      L = 0.0129;
      flow.set(0.1 * sign, -0.75, 0.65);
    } else if (zone === "neck") {
      L = 0.105;
      flow.set(0.62 * x, -1, 0.16);
    }
    if (comb)
      flow
        .fromBufferAttribute(comb, a)
        .multiplyScalar(u)
        .addScaledVector(tmp.fromBufferAttribute(comb, b), v)
        .addScaledVector(tmp.fromBufferAttribute(comb, c), w);
    // Coherent curls drive clumping. A small subset of guard hairs breaks the contour.
    const tuft = sin(43 * x - 23 * y + 31 * z + 0.75 * sin(55 * z + 75 * x));
    const wave = sin(37 * z + 58 * y - 13 * x + sin(103 * x + 66 * z));
    const fuzz = sin(123 * x + 71 * y - 112 * z + 1.7 * cos(28 * y + 18 * x));
    flow.addScaledVector(N, -flow.dot(N)).normalize();
    if (zone === "body") {
      const neck = smooth(0.15, 0.43, z) * smooth(0.64, 1, y);
      flow.x +=
        neck *
        (0.208 * sin(12 * x + 1.6 * sin(8 * y)) +
          0.57 * x +
          0.093 * sin(35 * x + 9 * y));
      flow.z -= 0.16 * neck;
    }
    const clump = sin(96 * x + 68 * z + 1.23 * cos(21 * y + 14 * x));
    flow.x += 0.142 * wave + 0.081 * fuzz + 0.116 * jitter() + 0.078 * clump;
    flow.y += 0.154 * tuft + 0.19 * jitter();
    flow.z += 0.132 * wave + 0.133 * jitter();
    const guard = rand() ** 12;
    flow
      .addScaledVector(
        N,
        0.243 + 0.026 * bib + 0.065 * tuft + 0.17 * jitter() + 0.21 * guard,
      )
      .normalize();
    L *=
      max(zone === "head" ? 0.15 : 0, amount) *
      (0.938 + 0.116 * wave + 0.045 * fuzz + 0.27 * jitter() + 0.553 * guard);
    const wide =
      (0.00118 + 0.00066 * jitter()) *
      widen *
      (0.85 + 0.15 * smooth(0.004, 0.033, L));
    let shade = max(
      0.18,
      0.933 +
        0.068 * wave +
        0.139 * fuzz +
        0.118 * clump +
        1.029 * jitter() +
        0.34 * guard,
    );
    // Very pale hairs have less melanin variation. Dark fur catches the
    // environment in the shader, without adding isolated white strands.
    const lightness = tone.x * 0.29 + tone.y * 0.57 + tone.z * 0.14;
    const pale = smooth(0.31, 0.67, lightness);
    const black = smooth(0.092, 0.014, lightness);
    shade += (1 - shade) * (0.59 * pale + 0.25 * black);
    let dark = 1;
    if (zone === "body") {
      dark =
        1 -
        0.135 * smooth(0.41, 0.1, y) -
        0.548 * smooth(1.086, 1.33, y) * smooth(0.06, 0.39, z);
      dark -=
        0.44 *
        smooth(0.19, 0.035, side) *
        smooth(0.83, 0.57, y) *
        smooth(0.12, 0.27, z);
      dark -=
        0.542 *
        smooth(0.18, 0.34, side) *
        smooth(0.6, 0.35, y) *
        smooth(0.21, 0.08, z) *
        smooth(-0.13, 0.08, z);
    } else if (zone === "head") {
      dark = 1 + 0.68 * smooth(1.318, 1.19, y) * smooth(0.38, 0.72, z);
    } else if (zone === "tail") {
      dark = 1 - 0.6 * smooth(0.104, 0.012, y);
    } else if (zone === "paw")
      dark = 1 - 0.31 * smooth(0.1, 0, y) - 0.231 * smooth(0.28, 0.11, z);
    if (zone === "body") {
      const under = smooth(1.08, 1.3, y) * smooth(0.09, 0.38, z);
      dark *= 1 - 0.24 * under;
      dark *= 1 - 0.18 * smooth(1.16, 1.33, y);
    }
    // A sparse layer of pale or charcoal guard hairs prevents uniform flat bands.
    const frost = rand();
    const guardMix = max(0.0, guard - 0.4) * 0.26;
    if (frost > 0.92) {
      const blend = (guardMix + 0.073) * (1 - 0.927 * black);
      tone.x += (0.69 - tone.x) * blend;
      tone.y += (0.601 - tone.y) * blend;
      tone.z += (0.513 - tone.z) * blend;
    } else if (frost < 0.11) {
      tone.multiplyScalar(0.39 + 0.47 * pale - 0.153 * guard);
    }
    const scale = 170 * sqrt(shade * max(0.085, dark));
    const p3 = 3 * k,
      p4 = 4 * k;
    q.toArray(roots, p3);
    norms[p4] = 127 * N.x;
    norms[p4 + 1] = 127 * N.y;
    norms[p4 + 2] = 127 * N.z;
    norms[p4 + 3] = jitter() * 245;
    flow.multiplyScalar(min(L, 0.199) * 163835).toArray(hair, p4);
    hair[p4 + 3] = min(32767, 8191750 * wide);
    color[p3] = min(255, scale * sqrt(tone.x));
    color[p3 + 1] = min(255, scale * sqrt(tone.y));
    color[p3 + 2] = min(255, scale * sqrt(tone.z));
    k++;
  }
  // The view-facing ribbon bends once and tapers to a point.
  const g = new T.InstancedBufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Float32Array.from({ length: 15 }, (_, j) => roots[j % 3]),
      3,
    ),
  );
  g.setAttribute(
    "taper",
    new T.Float32BufferAttribute(
      [-1, 0, 1, 0, -0.55, 0.55, 0.55, 0.55, 0, 1],
      2,
    ),
  );
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  for (const [name, arr, sz] of [
    ["root", roots, 3],
    ["furNormal", norms, 4],
    ["stroke", hair, 4],
    ["dye", color, 3],
  ])
    g.setAttribute(
      name,
      new T.InstancedBufferAttribute(arr, sz, name !== "root"),
    );
  g.instanceCount = k;
  const mat = new T.ShaderMaterial({
    vertexShader: movement + vertexShader,
    uniforms: { gesture: { value: gesture } },
    fragmentShader,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.name = "Plush";
  mesh.frustumCulled = false;
  mesh.userData.noShadow = true;
  mesh.userData.skipTint = true;
  model.add(mesh);
  return mesh;
}
