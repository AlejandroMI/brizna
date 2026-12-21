import * as T from "three";
import { clamp } from "./motion";

// Small parametric parts share a single indexed mesh. Vertex colours are in
// linear space and the resulting geometry uses the same rig as imported GLBs.
export function sculpt() {
  const positions = [],
    indices = [],
    colors = [],
    uv = [],
    normals = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    d = new T.Vector3(),
    tint = new T.Color();
  function grid(U, V, fn) {
    const start = positions.length / 3;
    for (let j = 0; j <= V; j++)
      for (let i = 0; i <= U; i++) {
        const color = fn(i / U, j / V, p, n);
        positions.push(p.x, p.y, p.z);
        n.normalize();
        normals.push(n.x, n.y, n.z);
        tint.set(color);
        colors.push(tint.r, tint.g, tint.b);
        uv.push(i / U, j / V);
        if (i && j) {
          const k = start + j * (U + 1) + i;
          indices.push(k - U - 2, k - U - 1, k, k - U - 2, k, k - 1);
        }
      }
  }
  function ball(center, radius, paint, rotation = [0, 0, 0], u = 20, v = 13) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(...rotation));
    const origin = new T.Vector3(...center),
      scale = new T.Vector3(...radius);
    grid(u, v, (a, b, p, n) => {
      const x = a * 2 * Math.PI,
        y = (b - 0.5) * Math.PI;
      d.set(Math.cos(x) * Math.cos(y), Math.sin(y), -Math.sin(x) * Math.cos(y));
      p.copy(d).multiply(scale).applyQuaternion(q).add(origin);
      n.copy(d).divide(scale).applyQuaternion(q);
      return typeof paint === "function" ? paint(a, b, p, n) : paint;
    });
  }
  function tube(
    points,
    radii,
    paint,
    {
      sides = 10,
      steps = points.length * 4,
      flatten = 1,
      axis = [1, 0, 0],
    } = {},
  ) {
    const curve = new T.CatmullRomCurve3(
      points.map((point) => new T.Vector3(...point)),
    );
    const path = curve.getPoints(steps);
    const ref = new T.Vector3(...axis).normalize();
    const x = new T.Vector3(),
      y = new T.Vector3(),
      z = new T.Vector3();
    let r, f;
    grid(sides, steps, (a, b, p, n) => {
      const index = Math.round(b * steps);
      if (!a) {
        const u = (radii.length - 1) * b,
          j = Math.min(radii.length - 2, Math.floor(u));
        r = Math.max(0.00005, radii[j] + (radii[j + 1] - radii[j]) * (u - j));
        f = typeof flatten === "function" ? flatten(b) : flatten;
        z.copy(path[Math.min(steps, index + 1)])
          .sub(path[Math.max(0, index - 1)])
          .normalize();
        if (Math.abs(ref.dot(z)) > 0.994)
          ref.set(Math.abs(z.x) < 0.5 ? 1 : 0, Math.abs(z.x) < 0.5 ? 0 : 1, 0);
        y.crossVectors(z, ref).normalize();
        x.crossVectors(y, z).normalize();
        ref.copy(x);
      }
      const sx = Math.cos(a * 2 * Math.PI),
        sy = Math.sin(a * 2 * Math.PI);
      p.copy(path[index])
        .addScaledVector(x, sx * r)
        .addScaledVector(y, sy * r * f);
      n.copy(x)
        .multiplyScalar(sx)
        .addScaledVector(y, sy / f);
      return typeof paint === "function" ? paint(a, b, p, n) : paint;
    });
  }
  function geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    return geo;
  }
  function mesh(options = {}) {
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.714,
      envMapIntensity: 0.74,
      ...options,
    });
    const m = new T.Mesh(geometry(), mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  return { grid, ball, tube, geometry, mesh };
}

export function replaceDonor(source, builder, options) {
  const g = builder.mesh(options);
  source.geometry.dispose();
  for (const texture of new Set(
    Object.values(source.material).filter((v) => v?.isTexture),
  ))
    texture.dispose();
  source.material.dispose();
  source.geometry = g.geometry;
  source.material = g.material;
  return source;
}

export function gradient(...colors) {
  const palette = colors.map((c) => new T.Color(c)),
    out = new T.Color();
  return (t) => {
    const y = clamp(t) * (palette.length - 1),
      k = Math.min(palette.length - 2, Math.floor(y));
    return out.copy(palette[k]).lerp(palette[k + 1], y - k);
  };
}
