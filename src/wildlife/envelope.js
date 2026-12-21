import * as T from "three";

// The studio derives its framing from unskinned positions, once at rest.
// Sample moving extremities here so that a wagging tail, wings, and the tips
// of long hairs fit at every yaw without making the camera pulse. The points
// never reach the renderer. They serve Box3 and the orbit's projection only.
const directions = [];
for (let i = 0; i < 80; i++) {
  const y = (2 * (i + 0.5)) / 80 - 1,
    r = Math.sqrt(1 - y * y),
    a = i * 2.39996323;
  directions.push(r * Math.cos(a), y, r * Math.sin(a));
}

function attach(source, points) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setDrawRange(0, 0);
  const m = new T.MeshBasicMaterial({ visible: false });
  const volume = new T.Mesh(geo, m);
  volume.name = "MotionBounds";
  source.add(volume);
}

export function envelope(source, spec, id) {
  if (id === "jelly" || id === "urchin") {
    // These animals move in vertex shaders, independently of the rig.
    // Enclose the maximum expansion of the bell and the longest spines.
    const points = [];
    const rings =
      id === "jelly"
        ? [
            [0.913, 0.134],
            [0.806, 0.505],
            [0.627, 0.761],
            [0.359, 0.931],
            [0.227, 0.976],
            [-0.181, 0.937],
            [-0.358, 0.852],
            [-0.626, 0.44],
            [-0.797, 0.394],
          ]
        : Array.from({ length: 13 }, (_, i) => [
            0.879 * Math.cos((i * Math.PI) / 12),
            1.024 * Math.sin((i * Math.PI) / 12),
          ]);
    for (const [h, r] of rings)
      for (let k = 0; k < 32; k++) {
        const a = (k * Math.PI) / 16;
        points.push(r * Math.cos(a), h, r * Math.sin(a));
      }
    attach(source, points);
    return;
  }
  if (!spec.r?.uniform) return;
  const peaks = new Float32Array(directions.length / 3).fill(-Infinity);
  const supports = new Float32Array(peaks.length * 7);
  function scan(geometry) {
    const { position, root, stroke, jointWeights } = geometry.attributes;
    if (!jointWeights) return;
    const pos = root || position;
    const step = Math.max(1, Math.floor(pos.count / (root ? 2400 : 1200)));
    for (let i = 0; i < pos.count; i += step) {
      let x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      if (stroke) {
        x += 0.24 * stroke.getX(i);
        y += 0.24 * stroke.getY(i);
        z += 0.24 * stroke.getZ(i);
      }
      for (let j = 0, k = 0; j < peaks.length; j++, k += 3) {
        const d =
          directions[k] * x + directions[k + 1] * y + directions[k + 2] * z;
        if (d <= peaks[j]) continue;
        peaks[j] = d;
        const at = j * 7;
        supports[at] = x;
        supports[at + 1] = y;
        supports[at + 2] = z;
        for (let c = 0; c < 4; c++)
          supports[at + 3 + c] = jointWeights.getComponent(i, c);
      }
    }
  }
  scan(source.geometry);
  for (const child of source.children)
    if (child.geometry?.attributes.jointWeights) scan(child.geometry);
  if (!Number.isFinite(peaks[0])) return;

  const transforms = spec.r.uniform.value;
  const points = [];
  for (let sample = 0; sample < 29; sample++) {
    spec.tick(
      sample === 0 ? 0.05 : 0.939 * sample + 0.216 * Math.sin(sample * 1.894),
    );
    for (let i = 0; i < supports.length; i += 7) {
      const x = supports[i],
        y = supports[i + 1],
        z = supports[i + 2];
      let a = x,
        b = y,
        c = z;
      for (let j = 0; j < 4; j++) {
        const w = supports[i + 3 + j];
        if (!w) continue;
        const m = transforms[j].elements;
        a += w * (x * m[0] + y * m[4] + z * m[8] + m[12]);
        b += w * (x * m[1] + y * m[5] + z * m[9] + m[13]);
        c += w * (x * m[2] + y * m[6] + z * m[10] + m[14]);
      }
      points.push(a * 1.018, b * 1.018, c * 1.018);
    }
  }
  spec.tick(0);
  for (const m of transforms) m.multiplyScalar(0);
  if (id === "peacock") {
    const fan = source.getObjectByName("IridescentTrain").geometry.attributes;
    for (let i = 0; i < fan.position.count; i++) {
      if (fan.feather.getY(i) < 1 || fan.feather.getW(i) > 0.15) continue;
      points.push(
        fan.position.getX(i) * 1.023,
        fan.position.getY(i) * 1.012,
        fan.position.getZ(i) + 0.019,
      );
    }
  }
  attach(source, points);
}
