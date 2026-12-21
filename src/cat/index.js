import { blazePigment, standardBlaze } from "./markings";
import * as T from "three";
import { face } from "./face";
import { body } from "./body";
import { plush } from "./fur";
import { eyes } from "./eyes";
import { tones } from "../coat";

// Dye the skin first so that each strand can take its colour from its root.
// The camera gives us nine estimates of white coverage, not a 3D scan.
function pigment(group, coat) {
  const base = new T.Color((tones[coat.color] || tones.gris)[1]),
    milk = new T.Color(0xf8f2ea),
    ginger = new T.Color(0xbb7749);
  const seed = coat.seed || 0,
    shift = coat.shift || 0,
    white = coat.white ?? 0.3;
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
  const map = coat.layout || Array(9).fill(white);
  const reference = { negro: 94, cobre: 186, cafe: 135, gris: 164 }[coat.color];
  if (reference && Number.isFinite(coat.median))
    base.multiplyScalar(
      T.MathUtils.clamp((coat.median + 48) / reference, 0.63, 1.38),
    );
  if (coat.color === "cafe" && coat.pattern === "rayas") base.setHex(0x846e58);
  if (coat.color === "negro") base.lerp(new T.Color(0x2d2927), 0.38);
  const a = new T.Color(),
    c = new T.Color(),
    p = new T.Vector3();
  group.updateMatrixWorld(true);
  group.traverse((mesh) => {
    if (mesh.userData.nose) {
      // The sampled coat is a palette hint, not an estimate of nose colour.
      if (coat.color === "negro" && coat.pattern === "liso")
        mesh.material.color.setHex(0x73656e);
      if (coat.pattern === "antifaz")
        mesh.material.color.setRGB(1.47, 1.54, 2.38);
      else if (coat.color === "nieve" || coat.color === "cobre")
        mesh.material.color.setRGB(1.15, 1.66, 1.91);
    }
    if (!mesh.userData.fur) return;
    const { position, color } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      const { x, y, z } = p;
      a.fromBufferAttribute(color, i);
      const luminance = 0.29 * a.r + 0.57 * a.g + 0.14 * a.b;
      const field =
        0.44 * Math.sin(x * 9 + z * 4 + seed) +
        0.32 * Math.cos(y * 8 - x * 3 + z * 6) +
        0.24 * Math.sin(z * 12 - y * 4 + 2 * seed) +
        0.034 * Math.sin(88 * x - 56 * z + 42 * y);
      const u = T.MathUtils.clamp(1 + x * 1.94, 0, 2),
        v = T.MathUtils.clamp(2 - y, 0, 2),
        ix = Math.min(1, Math.floor(u)),
        iy = Math.min(1, Math.floor(v));
      const row = (j) =>
        T.MathUtils.lerp(map[3 * j + ix], map[3 * j + ix + 1], u - ix);
      const patch = T.MathUtils.lerp(row(iy), row(iy + 1), v - iy);
      let amount = 0;
      if (coat.pattern === "antifaz")
        amount = blazePigment(
          mesh.userData.fur,
          position,
          i,
          p,
          coat.markings || standardBlaze,
        );
      else if (coat.pattern === "esmoquin") {
        const sock = 1 - smooth(y + 0.042 * field, 0.14, 0.196);
        const bib =
          smooth(z, 0.28, 0.45) *
          (1 - smooth(Math.abs(x - shift) - field * 0.061, 0.025, 0.201)) *
          smooth(y, 0.35, 0.72) *
          (1 - smooth(y, 1.27, 1.52));
        amount = mesh.userData.fur === "tail" ? 0 : Math.max(sock, bib);
      } else if (["manchas", "tricolor"].includes(coat.pattern)) {
        amount = smooth(
          0.54 * field + 0.85 * (patch - white) + shift * x + white,
          0.43,
          0.53,
        );
      }
      c.copy(base);
      if (coat.pattern === "tricolor") {
        const russet = smooth(
          Math.sin(
            x * 13 +
              y * 4 -
              z * 6 +
              seed +
              0.53 * Math.sin(13 * y - 11 * x + seed),
          ) +
            0.73 * field,
          0.09,
          0.48,
        );
        c.lerp(ginger, russet);
        c.multiplyScalar(
          1 + russet * (smooth(luminance, 0.029, 0.28) * 0.41 - 0.19),
        );
      }
      c.lerp(milk, amount);
      c.multiplyScalar(
        coat.pattern === "rayas"
          ? T.MathUtils.clamp(
              luminance * 3.42,
              coat.color === "cobre" ? 0.166 : 0.094,
              1.46,
            )
          : 0.77 + 0.39 * luminance,
      );
      if (mesh.userData.fur === "ear") {
        const inner = 1 - mesh.geometry.attributes.furLength.getX(i);
        c.lerp(a, inner * (coat.color === "nieve" ? 0.79 : 0.87));
      }
      if (mesh.userData.fur === "head") {
        const localY = position.getY(i),
          localZ = position.getZ(i);
        const face = smooth(localZ, 0.58, 0.731);
        // Keep the eye rims legible through a coat change.
        const aroundEyes =
          (1 - smooth(Math.abs(localY - 1.58), 0.066, 0.093)) *
          (1 - smooth(Math.abs(position.getX(i)), 0.292, 0.325));
        c.lerp(
          a,
          face * aroundEyes * (1 - smooth(luminance, 0.02, 0.051)) * 0.76,
        );
        if (coat.pattern === "rayas") {
          const jaw = 1 - smooth(localY, 1.258, 1.35);
          c.lerp(
            milk,
            face * (0.46 * jaw + 0.493 * smooth(luminance, 0.43, 0.81)),
          );
        }
      }
      color.setXYZ(i, c.r, c.g, c.b);
    }
  });
}
export function tabby(coat = null, count = 240000) {
  const model = new T.Group(),
    torso = body(),
    head = face(),
    joint = new T.Group();

  head.position.set(0, -1.56, -0.35);
  joint.add(head);
  joint.rotation.set(-0.155, 0.241, -0.021, "YXZ");
  joint.scale.setScalar(0.643);
  joint.position.set(0.037, 1.495, 0.328);
  model.add(torso, joint);
  if (coat) pigment(model, coat);
  const glance = eyes(
    head.getObjectByName("Tabby_head"),
    coat?.pattern === "antifaz" && coat.color === "negro",
  );
  head.add(glance.model);
  const posture = new T.Vector3(),
    ears = new T.Vector3();
  plush(torso, Math.round(count * 0.69), posture);
  plush(head, Math.round(count * 0.31), ears);
  const smooth = T.MathUtils.smoothstep;
  let t = 0;
  const hold = (start, end, ease) =>
    smooth(t, start, start + ease) - smooth(t, end, end + ease);
  const pulse = (start, rise, fall) =>
    smooth(t, start, start + rise) -
    smooth(t, start + rise, start + rise + fall);
  return {
    model,
    tick(time) {
      // Eyes find a point first, the chin follows and settles. Keep an
      // occasional longer, relaxed blink independent from breathing.
      t = time % 16;
      const rest =
        pulse(2.18, 0.117, 0.212) +
        pulse(7.76, 0.163, 0.321) +
        0.71 * pulse(12.412, 0.086, 0.181);
      const breath = Math.sin(time * 2.15 + 0.16 * Math.sin(0.85 * time));
      const listen = hold(3.43, 5.91, 0.54);
      const watch = hold(9.63, 12.41, 0.63);
      joint.rotation.y =
        0.241 + 0.023 * Math.sin(time * 0.991) - 0.294 * listen + 0.257 * watch;
      joint.rotation.x =
        -0.155 + 0.01 * breath + 0.043 * rest - 0.134 * listen + 0.092 * watch;
      joint.rotation.z = -0.021 - 0.068 * listen + 0.085 * watch;
      joint.position.y = 1.495 + 0.003 * breath - 0.004 * rest + 0.017 * listen;
      joint.position.x = 0.037 - 0.025 * listen + 0.015 * watch;
      // A soft curl of the tail and separate pinna reflexes, away
      // from the blink beats. The fur follows on the GPU.
      const flick =
        pulse(1.07, 0.37, 0.62) +
        0.43 * pulse(6.72, 0.23, 0.43) +
        0.69 * pulse(11.62, 0.49, 0.79) +
        0.2 * pulse(13.71, 0.21, 0.47);
      posture.set(breath, joint.position.x - 0.037, flick);
      ears.set(
        0.57 * pulse(3.21, 0.137, 0.22) +
          pulse(11.18, 0.117, 0.235) +
          0.23 * listen,
        0.93 * pulse(1.53, 0.1, 0.235) +
          0.47 * pulse(1.97, 0.081, 0.166) +
          0.38 * watch,
      );
      const seekLeft = hold(3.213, 5.78, 0.118);
      const seekRight = hold(9.39, 12.36, 0.137);
      glance.update(
        rest,
        -0.19 * seekLeft +
          0.137 * listen +
          0.201 * seekRight -
          0.151 * watch +
          0.043 * hold(1.34, 2.1, 0.087),
        0.108 * seekLeft - 0.071 * listen - 0.09 * seekRight + 0.061 * watch,
        0.97 +
          0.044 * Math.sin(time * 1.196) +
          0.21 * seekLeft +
          0.16 * seekRight,
      );
    },
  };
}
