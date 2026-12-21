import { catLight, findBlaze, currentBlaze } from "./cat/markings";
import { photoData } from "./album";
import * as T from "three";
let next = 0;
const jobs = new Map();
window.furResult = (token, map) => {
  jobs.get(token)?.(map);
};
export async function estimate(jpeg, id) {
  if (!window.Brizna?.fur) return;
  try {
    if (jpeg?.startsWith("blob:")) jpeg = await photoData(jpeg);
    const data = jpeg?.split(",")[1];
    if (!data) return;
    const token = ++next;
    const map = await new Promise((ok) => {
      const finish = (result) => {
        jobs.delete(token);
        clearTimeout(timeout);
        ok(result);
      };
      const timeout = setTimeout(() => finish(null), 8000);
      jobs.set(token, finish);
      try {
        window.Brizna.fur(data, token);
      } catch {
        finish(null);
      }
    });
    if (map) return analyzeCoat(atob(map), id);
  } catch {
    // A missing image or malformed bridge result must not prevent saving the photo.
    return;
  }
}

// The bridge sends a 64 by 64 RGB mask. The fourth byte is the
// Pascal VOC class number, not an opacity or confidence value.
const N = 64;
function subject(bytes, id) {
  const bits = new Uint8Array(N * N);
  let cats = 0,
    dogs = 0;
  for (let i = 0; i < bits.length; i++) {
    const k = bytes.charCodeAt(4 * i + 3);
    if (k === 8) cats++;
    if (k === 12) dogs++;
    bits[i] = k;
  }
  // Only let the mask nominate an animal when one class is clearly dominant.
  const label =
    id || (cats > dogs * 3 ? "cat" : dogs > cats * 3 ? "dog" : null);
  if (label !== "cat" && label !== "dog") return;
  const kind = label === "cat" ? 8 : 12;
  const min = id ? 176 : 651;
  if ((kind === 8 ? cats : dogs) < min) return;
  const components = [];
  const at = (i) => bytes.charCodeAt(i * 4 + 3) === kind;
  for (let start = 0; start < bits.length; start++) {
    if (bits[start] !== kind) continue;
    const pending = [start],
      core = [];
    bits[start] = 0;
    let cx = 0,
      cy = 0;
    for (let j = 0; j < pending.length; j++) {
      const i = pending[j],
        x = i % N,
        y = i >> 6;
      cx += x;
      cy += y;
      let edge = false;
      for (const k of [
        x ? i - 1 : i,
        x < N - 1 ? i + 1 : i,
        y ? i - N : i,
        y < N - 1 ? i + N : i,
      ]) {
        if (!at(k)) edge = true;
        else if (bits[k] === kind) {
          bits[k] = 0;
          pending.push(k);
        }
      }
      // Ignore the one-pixel fringe, often a wall or the animal's shadow.
      if (!edge) core.push(i);
    }
    const area = pending.length;
    if (area < min || core.length < Math.max(96, 0.5 * area)) continue;
    const distance = Math.hypot(cx / area - 31.5, cy / area - 31.5);
    components.push({ core, score: area / (1 + (distance * distance) / 650) });
  }
  components.sort((a, b) => b.score - a.score);
  // Two similarly prominent animals need a closer crop.
  if (!components.length || components[1]?.score > components[0].score * 0.8)
    return;
  return { indices: components[0].core, label };
}

function striped(pixels, grid, exposure = 1) {
  // Repeated dark troughs with lighter neighbours on both sides. A smooth
  // shadow or a single transition to a white bib is not a stripe.
  let hits = 0;
  const rows = new Set(),
    cols = new Set();
  for (const { x, y, v } of pixels) {
    const cut = v + Math.max(22 * exposure, 0.24 * v);
    const i = y * N + x;
    for (const d of [2, 3, 4]) {
      if (
        (x >= d && x + d < N && grid[i - d]?.v > cut && grid[i + d]?.v > cut) ||
        (grid[i - N * d]?.v > cut && grid[i + N * d]?.v > cut)
      ) {
        hits++;
        rows.add(y);
        cols.add(x);
        break;
      }
    }
  }
  return (
    hits >= Math.max(14, 0.078 * pixels.length) &&
    rows.size >= 5 &&
    cols.size >= 5
  );
}

export function analyzeCoat(bytes, id) {
  if (bytes?.length !== 4 * N * N) return;
  const mask = subject(bytes, id);
  if (!mask) return;
  const { indices, label } = mask;
  const pixels = [],
    grid = new Array(N * N);
  let xmin = N,
    ymin = N,
    xmax = 0,
    ymax = 0;
  for (const i of indices) {
    const x = i % N,
      y = i >> 6;
    const r = bytes.charCodeAt(4 * i),
      g = bytes.charCodeAt(4 * i + 1),
      b = bytes.charCodeAt(4 * i + 2);
    const v = 0.28 * r + 0.56 * g + 0.16 * b;
    const warm =
      r - b > Math.max(27, 0.25 * r) &&
      r - g > Math.max(10, 0.1 * r) &&
      g > b + 4 &&
      r > 66;
    const pale =
      v >= 174 && !warm && Math.max(r, g, b) - Math.min(r, g, b) < 0.31 * v;
    const black = v < 68 && !warm;
    const saturation =
      (Math.max(r, g, b) - Math.min(r, g, b)) / (1 + Math.max(r, g, b));
    const p = { x, y, v, warm, pale, black, r, g, b, saturation };
    grid[i] = p;
    pixels.push(p);
    xmin = Math.min(xmin, x);
    xmax = Math.max(xmax, x);
    ymin = Math.min(ymin, y);
    ymax = Math.max(ymax, y);
  }
  pixels.sort((a, b) => a.v - b.v);
  const pct = (q, ps = pixels) => ps[Math.floor(ps.length * q)].v;
  const ratio = (fn) => pixels.filter(fn).length / pixels.length;
  const light = label === "cat" ? catLight(pixels, grid) : null;
  const orange = ratio((p) => p.warm),
    dark = ratio((p) => p.black),
    white = ratio((p) => p.pale);
  const brightWarm = ratio((p) => p.warm && p.v >= 120);
  // Use a local contrast check before turning exposure changes into patches.
  const edge = ratio(({ x, y, v, pale }) => {
    if (!pale) return false;
    const i = y * N + x;
    const contrast = (p) => p && (p.v < v - 68 || (p.warm && p.v > 120));
    return (
      contrast(grid[i - N * 2]) ||
      contrast(grid[i + N * 2]) ||
      (x >= 2 && contrast(grid[i - 2])) ||
      (x < N - 2 && contrast(grid[i + 2]))
    );
  });
  const ink =
    light?.piebald ||
    (white >= 0.095 &&
      dark >= 0.105 &&
      pct(0.92) - pct(0.08) > 125 &&
      edge >= 0.004);
  // White fur often turns amber only on the unlit side. Require warm
  // midtones in the light before choosing ginger over a pale subject.
  const shadedWhite =
    white > 0.27 &&
    pct(0.5) > 138 &&
    pct(0.8) > 181 &&
    brightWarm < 0.13 &&
    dark < 0.075;
  const ginger =
    (white < 0.22 ? orange >= 0.26 : brightWarm > 0.16) && dark < 0.5;
  const tri =
    ink &&
    orange > 0.075 &&
    brightWarm > 0.04 &&
    (white > 0.15 || brightWarm > 0.1);
  const mixed =
    ink ||
    (!shadedWhite &&
      white > 0.135 &&
      white < 0.86 &&
      edge >= 0.004 &&
      (ginger || pct(0.88) - pct(0.12) > 88));
  const base = mixed ? pixels.filter((p) => (ink ? p.black : !p.pale)) : pixels;
  const median = pct(0.5, base);
  const markings = light?.piebald ? findBlaze(pixels, light) : null;
  const brown =
    light?.brown &&
    !mixed &&
    striped(pixels, grid, Math.min(1, light.bright / 150));
  const color = brown
    ? "cafe"
    : ink
      ? "negro"
      : ginger
        ? median >= 105 || brightWarm > 0.29
          ? "cobre"
          : "cafe"
        : shadedWhite || (!mixed && median >= 171)
          ? "nieve"
          : median < 68
            ? "negro"
            : "gris";
  const pattern = markings
    ? "antifaz"
    : brown
      ? "rayas"
      : tri
        ? "tricolor"
        : mixed
          ? ink && white < 0.31 && dark > 0.45
            ? "esmoquin"
            : "manchas"
          : label === "cat" &&
              ["cafe", "cobre", "gris"].includes(color) &&
              striped(pixels, grid)
            ? "rayas"
            : "liso";
  let hash = 1,
    cx = 0,
    cy = 0;
  const tiles = new Uint16Array(9),
    milk = new Uint16Array(9);
  const width = xmax - xmin + 1,
    height = ymax - ymin + 1;
  for (const { x, y, pale, v } of pixels) {
    const tx = (x - xmin + 0.5) / width,
      ty = (y - ymin + 0.5) / height;
    const box = Math.floor(tx * 3) + 3 * Math.floor(ty * 3);
    tiles[box]++;
    if (pale) {
      milk[box]++;
      cx += tx - 0.5;
      cy += ty - 0.5;
    }
    hash = (Math.imul(hash, 31) + Math.round(v)) >>> 0;
  }
  const layout = Array.from(tiles, (n, j) => (milk[j] + white * 12) / (n + 12));
  return {
    color,
    pattern,
    label,
    layout,
    seed: (hash % 937) / 67,
    white,
    orange,
    shift: white
      ? Math.max(-0.21, Math.min(0.21, cx / (white * pixels.length)))
      : 0,
    high: cy < 0,
    segmented: true,
    ...(markings ? { markings } : {}),
    median,
  };
}

// Pattern settings from a solid white coat can hide a manually chosen
// colour. Reset the pattern map when the user creates markings from scratch.
export function manualCoat(previous, color, pattern) {
  const c = { ...previous, color, pattern, edited: true };
  if (pattern === "antifaz") {
    c.markings = currentBlaze(previous?.markings);
    c.white = c.markings.coverage;
  } else delete c.markings;
  if (!Number.isFinite(c.seed)) c.seed = 1;
  if (!Number.isFinite(c.shift)) c.shift = 0;
  if (previous?.color !== color || !Number.isFinite(c.median))
    c.median = { negro: 46, cobre: 138, cafe: 87, gris: 116, nieve: 210 }[
      color
    ];
  if (!Number.isFinite(c.white) || previous?.pattern !== pattern) {
    c.white =
      pattern === "antifaz"
        ? c.white
        : pattern === "esmoquin"
          ? 0.2
          : pattern === "manchas" || pattern === "tricolor"
            ? 0.34
            : 0;
    c.layout = Array(9).fill(c.white);
    c.shift = 0;
  }
  return c;
}
export const tones = {
  cobre: ["Canela", "#de873e"],
  cafe: ["Castaño", "#794227"],
  negro: ["Negro", "#25242a"],
  gris: ["Gris", "#88888b"],
  nieve: ["Blanco", "#edeae3"],
};
export const patterns = {
  liso: "Liso",
  rayas: "Atigrado",
  esmoquin: "Pecho blanco",
  manchas: "Manchas",
  tricolor: "Tricolor",
  antifaz: "Antifaz",
};
export function tint(mesh, coat, id) {
  const { material, geometry } = mesh;
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox,
    size = bounds.getSize(new T.Vector3());
  const tone = new T.Color((tones[coat.color] || tones.negro)[1]);
  const factor =
    coat.color === "nieve" ||
    !Number.isFinite(coat.median) ||
    !tones[coat.color]
      ? 1
      : Math.max(
          0.63,
          Math.min(
            1.38,
            (coat.median + 48) /
              {
                negro: 94,
                cobre: 186,
                cafe: 135,
                gris: 164,
                bicolor: 121,
                carey: 132,
              }[coat.color],
          ),
        );
  tone.multiplyScalar(factor);
  const kind = Object.keys(patterns).indexOf(coat.pattern);
  material.customProgramCacheKey = () => "brizna-fur-v1";
  const layout = coat.layout || Array(9).fill(coat.white ?? 0.3);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      zones: { value: new T.Matrix3().fromArray(layout) },
      coatBase: { value: tone },
      coatOrigin: { value: bounds.min },
      coatSpan: { value: size },
      details: {
        value: new T.Vector4(
          coat.seed ?? 1,
          coat.white ?? 0.3,
          coat.shift ?? 0,
          kind,
        ),
      },
      isCat: { value: id === "cat" ? 1 : 0 },
    });
    shader.vertexShader =
      "varying vec3 pet; uniform vec3 coatOrigin,coatSpan;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n pet=(position-coatOrigin)/coatSpan;",
      );
    shader.fragmentShader =
      `
 varying vec3 pet;
 uniform mat3 zones;
 uniform vec3 coatBase;
 uniform vec4 details;
 uniform float isCat;
 float waves(vec3 p){
 return .43*sin(p.x*11.+p.z*6.+details.x)+.33*cos(p.y*18.-p.x*4.+p.z*9.)+.24*sin(p.z*20.-p.y*6.+details.x*2.);
 }
 ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
 #include <map_fragment>
 vec3 source=diffuseColor.rgb;
 float brightness=dot(source,vec3(.29,.57,.14));
 float y=pet.y,x=pet.x-.5,z=pet.z;
 float type=details.w;
 float wrinkle=.075*waves(pet*4.)+.026*waves(pet*13.)+.015*waves(pet*40.);
 float fields=waves(pet)+wrinkle;
 float milk=clamp(details.y,.12,.74);
 float chin=smoothstep(.72,.93,z)*(1.-smoothstep(.0,.11,abs(x)-wrinkle*.22))*smoothstep(.02,.24,y)*(1.-smoothstep(.65,.85,y));
 float bib=smoothstep(.62,.85,z)*(1.-smoothstep(.035,.19,abs(x-details.z*.26)-wrinkle*.44))*smoothstep(.11,.32,y)*(1.-smoothstep(.47,.72,y));
 float sock=1.-smoothstep(.05,.085,y+.024*fields);
 vec3 columns=vec3(max(0.,-x*2.),1.-abs(x)*2.,max(0.,x*2.));
 vec3 rows=vec3(max(0.,2.*y-1.),1.-abs(y*2.-1.),max(0.,1.-y*2.));
 float localMilk=dot(columns,zones*rows);
 float marking=0.;
 if(type>1.5&&type<2.5)marking=max(sock,max(chin,bib)*1.5+fields*.12+localMilk*.38);
 if(type>2.5)marking=smoothstep(.40-milk,.49-milk,fields*.73+.82*(localMilk-milk)+details.z*x);
 vec3 fur=coatBase;
 if(type>3.5)fur=mix(fur,vec3(.62,.217,.045),smoothstep(.22,.31,waves(pet*1.28+vec3(3.1))+wrinkle));
 fur=mix(fur,vec3(.88,.85,.77),clamp(marking,0.,1.));
 float tex=clamp(brightness*2.35,.17,1.32);
 float relief=mix(.63+.36*tex,tex,float(type>.5&&type<1.5));
 if(type>.5&&type<1.5&&isCat<.5)relief*=.77+.23*sin(64.*z+5.*fields);
 float preserve=isCat>.5?smoothstep(.012,.065,source.g-source.r*.914)*smoothstep(.61,.74,y):1.-smoothstep(.018,.054,brightness);
 preserve=max(preserve,1.-smoothstep(.006,.031,brightness));
 preserve=max(preserve,smoothstep(.03,.13,source.b-source.g+.29*(source.r-source.g))*smoothstep(.64,.84,y));
 diffuseColor.rgb=mix(fur*relief,source,preserve);
 `,
      );
  };
}
