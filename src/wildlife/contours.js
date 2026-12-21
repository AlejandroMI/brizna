import * as T from "three";
import { ease } from "./motion";

// Rework the existing topology, preserving vertex IDs, UVs and the face atlas.
export function refine(source, id) {
  if (
    ![
      "leopard",
      "tiger",
      "sloth",
      "panda",
      "chimp",
      "koala",
      "bear",
      "beaver",
      "lynx",
    ].includes(id)
  )
    return;
  const geo = source.geometry,
    p = geo.attributes.position;
  if (["lynx", "leopard"].includes(id))
    source.material.normalScale?.set(0.253, 0.253);
  if (id === "tiger") {
    source.material.normalScale?.set(0.24, 0.24);
    source.material.roughness = 0.91;
  }
  const tail =
    id === "tiger"
      ? new T.CatmullRomCurve3(
          [
            [0, 0.205, -0.571],
            [0.014, 0.166, -0.722],
            [0.047, 0.048, -0.799],
            [0.1, -0.162, -0.828],
            [0.155, -0.367, -0.86],
            [0.167, -0.466, -0.92],
            [0.115, -0.477, -1.03],
            [0.058, -0.382, -1.086],
          ].map((point) => new T.Vector3(...point)),
        )
      : null;
  if (id === "leopard") {
    const index = geo.index.array,
      kept = [];
    for (let j = 0; j < index.length; j += 3) {
      const a = index[j],
        b = index[j + 1],
        c = index[j + 2];
      if ((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 < -0.791) continue;
      kept.push(a, b, c);
    }
    geo.setIndex(kept);
  }
  if (id === "beaver") {
    const index = geo.index.array,
      kept = [];
    for (let j = 0; j < index.length; j += 3) {
      const a = index[j],
        b = index[j + 1],
        c = index[j + 2];
      const bottom = (p.getY(a) + p.getY(b) + p.getY(c)) / 3;
      const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
      const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3;
      if (bottom < -0.565 && z > 0.042 && Math.abs(x) < 0.286) continue;
      if (bottom < -0.642 && z > 0.03) continue;
      kept.push(a, b, c);
    }
    geo.setIndex(kept);
  }
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (id === "tiger") {
      // Offset the far paws so the silhouette reads as four individual limbs.
      const stance = ease(-0.038, -0.588, y) * Math.tanh(x * 23);
      if (y < -0.548 && z > -0.587) {
        const paws =
          ease(-0.548, -0.616, y) *
          ease(z > 0 ? 0.394 : -0.502, z > 0 ? 0.489 : -0.417, z);
        const toe = Math.abs(x) - 0.147;
        const crease =
          Math.exp(-((toe / 0.006) ** 2)) +
          Math.exp(-(((Math.abs(toe) - 0.039) / 0.007) ** 2));
        const central = ease(0.072, 0.014, Math.abs(toe));
        z += paws * (0.009 * central - 0.012 * crease);
        y -= paws * crease * 0.005;
      }
      z += stance * (z > 0 ? 0.089 : -0.068);
      x += stance * 0.008;
      if (y > 0.01 && z > 0.295) {
        // A broad, low brow, recessed sockets, extended nasal bridge,
        // rounded pinnae and a narrower lower jaw. In rest coordinates,
        // so that UV landmarks on the nose and lips move with the skin.
        const ax = Math.abs(x),
          skull = ease(0.31, 0.673, z) * ease(0.01, 0.19, y);
        const muzzle = ease(0.741, 0.948, z) * ease(0.505, 0.353, y);
        const nose = ease(0.872, 0.953, z) * ease(0.482, 0.36, y);
        const ear =
          ease(0.097, 0.181, ax) *
          ease(0.481, 0.594, y) *
          ease(0.862, 0.748, z);
        const earTip = ear * ease(0.568, 0.65, y);
        const socket =
          Math.exp(-((ax - 0.08) ** 2 / 0.0021 + (y - 0.45) ** 2 / 0.00111)) *
          ease(0.704, 0.817, z);
        const brow =
          Math.exp(-((ax - 0.085) ** 2 / 0.0051 + (y - 0.492) ** 2 / 0.00087)) *
          ease(0.704, 0.818, z);
        const chin = ease(0.81, 0.914, z) * ease(0.316, 0.264, y);
        const cheek = ease(0.141, 0.232, ax) * skull * ease(0.58, 0.46, y);
        x *=
          1 -
          0.063 * skull -
          0.063 * cheek +
          0.128 * muzzle +
          0.142 * chin -
          0.029 * ear -
          0.012 * earTip;
        x += Math.sign(x) * (0.003 * ear - 0.006 * earTip);
        y +=
          skull * (0.004 - 0.011 * ease(0.451, 0.312, y)) -
          0.024 * muzzle -
          0.012 * chin;
        y +=
          ear * (0.019 + 0.21 * (y - 0.546)) -
          0.023 * earTip +
          0.014 * ear * ease(0.515, 0.59, y) * ease(0.654, 0.63, y);
        z +=
          muzzle * 0.023 +
          0.008 * nose +
          0.01 * chin -
          0.019 * socket +
          0.009 * brow;
        z += ear * (0.245 * (z - 0.682) - 0.055);
      }
    }
    if (id === "tiger" && z < -0.575 && y > 0.025) {
      const t = Math.min(1, (-z - 0.575) / 0.368);
      const blend = ease(0.01, 0.14, t);
      if (blend > 0) {
        const center = tail.getPointAt(t),
          axis = tail.getTangentAt(t);
        const up = axis
          .clone()
          .cross(new T.Vector3(1, 0, 0))
          .negate()
          .normalize();
        const right = axis.clone().cross(up).normalize();
        const h = 0.204 - 0.059 * t;
        const radius = 0.49 - 0.055 * t + 0.13 * ease(0.62, 1, t);
        center
          .addScaledVector(up, (y - h) * radius)
          .addScaledVector(right, x * radius);
        x += (center.x - x) * blend;
        y += (center.y - y) * blend;
        z += (center.z - z) * blend;
      }
    }
    if (id === "leopard") {
      // Bring the head out of its deep crouch. The tail in the source is
      // welded to one flank, so the last ring is covered by a new tail root.
      if (z < -0.801) {
        const tuck = ease(-0.801, -0.827, z);
        z += (-0.754 - z) * tuck;
        x += (-0.091 - x) * tuck;
        y += (0.306 - y) * tuck;
      }
      const dx = x + 0.174;
      const neck = ease(0.256, 0.664, z) * ease(-0.238, 0.073, y + 0.231 * z);
      const head = ease(0.422, 0.711, z) * ease(-0.321, -0.074, y);
      const diaphragm = ease(0.412, 0.145, z) * ease(-0.492, -0.185, z);
      const core = ease(-0.474, -0.051, y) * (1 - head);
      const chin = ease(-0.022, -0.164, y) * ease(0.64, 0.772, z);
      const lift = 0.395 * head;
      const Y = y - 0.151,
        Z = z - 0.743;
      const muzzle = ease(0.104, -0.041, y) * ease(0.731, 0.914, z);
      const flank = 1 - 0.12 * core;
      x = -0.174 + dx * flank + 0.052 * (x + 0.108) * muzzle;
      y = 0.151 + Y * Math.cos(lift) + Z * Math.sin(lift);
      y +=
        0.235 * neck +
        0.081 * chin +
        (0.052 + 0.058 * diaphragm - 0.212 * (y - 0.046)) * core;
      z =
        0.743 +
        Z * Math.cos(lift) -
        Y * Math.sin(lift) +
        0.166 * Math.tanh(z * 2.88) -
        0.014 * muzzle +
        0.047 * chin;
      const jaw = ease(0.255, 0.175, y) * ease(0.93, 1.078, z);
      x += (x + 0.089) * jaw * 0.548;
      z -= 0.028 * jaw;
      y += 0.033 * jaw;
    }
    if (id === "sloth" && z < -0.2) {
      const u = (-z - 0.2) / 0.7,
        blend = ease(0, 0.96, u);
      const taper = 1 + 0.8 * blend;
      x *= taper;
      y = (y + 0.35 * (1 - u)) * taper - 0.35 * (1 - u) - 0.276 * blend;
      z = -0.2 - 0.387 * Math.sin(u * 1.52);
    }
    if (id === "panda" && z < -0.4) {
      const s = ease(-0.4, -0.79, z);
      x *= 1 - 0.36 * s;
      z = -0.4 + (z + 0.4) * 0.36;
      y = (y + 0.64) * (1 - 0.37 * s) - 0.64 + 0.047 * s;
    }
    if (id === "chimp" && z < -0.41) {
      const s = ease(-0.41, -0.77, z);
      z = -0.41 + (z + 0.41) * (0.56 - 0.23 * s);
      y += s * 0.064;
    }
    if (id === "koala" && z < -0.54) {
      const s = ease(-0.54, -0.84, z);
      z = -0.54 + (z + 0.54) * (0.6 - 0.19 * s);
      y += s * 0.061;
    }
    if (id === "bear" && z < -0.857 && y < 0 && Math.abs(x) < 0.082) {
      y += 0.217 * ease(0.027, -0.26, y) * ease(-0.857, -0.905, z);
    }
    if (id === "beaver") {
      if (z < -0.42) {
        const s = ease(-0.422, -0.831, z);
        z = -0.42 + (z + 0.42) * 0.523;
        x *= 1 + 0.462 * s;
        y = (y + 0.493) * (1 - 0.816 * s) - 0.493;
      }
      if (y < -0.573 && z > 0.042 && Math.abs(x) < 0.286) {
        y = Math.max(y, -0.602);
        z = Math.min(0.211, z);
      }
    }
    if (id === "lynx") {
      const tip = ease(-0.411, -0.585, z);
      if (z < -0.411) {
        x += (0.031 - x) * 0.617 * tip;
        z = -0.411 + (z + 0.411) * (0.555 - 0.087 * tip);
        y += 0.029 * tip;
      }
      if (z > 0.538) {
        const side = Math.abs(x - 0.063);
        const beard = ease(0.132, 0.223, side) * ease(0.473, 0.207, y);
        y += 0.054 * beard;
        const ears = ease(0.714, 0.852, y);
        x += Math.sign(x - 0.063) * ears * 0.016;
      }
    }
    p.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  // Smooth the split UV islands after reshaping.
  const normals = geo.attributes.normal,
    bins = new Map(),
    tmp = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const k =
      Math.round(p.getX(i) * 8192) +
      Math.round(p.getY(i) * 8192) * 32768 +
      Math.round(p.getZ(i) * 8192) * 1073741824;
    if (!bins.has(k)) bins.set(k, [i]);
    else bins.get(k).push(i);
  }
  for (const list of bins.values())
    if (list.length > 1) {
      tmp.set(0, 0, 0);
      for (const i of list) {
        tmp.x += normals.getX(i);
        tmp.y += normals.getY(i);
        tmp.z += normals.getZ(i);
      }
      tmp.normalize();
      for (const i of list) normals.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}
