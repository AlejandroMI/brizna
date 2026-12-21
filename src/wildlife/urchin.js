import * as T from "three";
import { randomStream, ease } from "./motion";
import { gradient, sculpt, replaceDonor } from "./sculpt";

// The spine roots stay fixed. Each tip describes a small independent arc,
// with neighbouring spines responding together to the same slow current.
export function urchin(source) {
  const body = sculpt(),
    s = sculpt(),
    rand = randomStream(417);
  const tint = gradient(
    0x171329,
    0x23162a,
    0x382448,
    0x6a4b83,
    0x9f739e,
    0xe1b4be,
  );
  const tau = Math.PI * 2;
  body.ball(
    [0, 0, 0],
    [0.634, 0.445, 0.636],
    (u, v) => {
      const petals = Math.cos(u * tau * 5);
      return tint(0.117 + 0.127 * petals + 0.159 * rand());
    },
    [0, 0, 0],
    86,
    48,
  );
  const up = new T.Vector3(0, 1, 0),
    x = new T.Vector3(),
    y = new T.Vector3(),
    dir = new T.Vector3(),
    root = new T.Vector3();
  for (let row = 0; row < 32; row++) {
    const latitude = ((row + 0.925) / 33) * Math.PI;
    const a = Math.sin(latitude),
      b = Math.cos(latitude);
    const count = 4 + Math.floor(a * 62);
    for (let j = 0; j < count; j++) {
      const angle = (tau * (j + 0.5 * (row % 2) + rand() * 0.317)) / count;
      const primary = (j + row) % 3 === 0;
      const large = primary && a > 0.27;
      const face = Math.sin(5 * angle + 0.336 * b);
      root.set(
        Math.cos(angle) * a * 0.619,
        b * 0.432,
        Math.sin(angle) * a * 0.62,
      );
      dir.set(root.x, b * 0.641, root.z).normalize();
      x.crossVectors(up, dir).normalize();
      y.crossVectors(dir, x).normalize();
      const tilt = (rand() - 0.5) * 0.443;
      dir
        .addScaledVector(x, tilt)
        .addScaledVector(y, (rand() - 0.5) * 0.354)
        .normalize();
      const feet = 1 - ease(-0.71, -0.953, b);
      const length =
        ((large ? 0.221 : 0.106) + rand() * (large ? 0.173 : 0.119)) *
        (0.46 + 0.54 * feet);
      const width = (large ? 0.021 : 0.011) * (0.84 + 0.463 * rand());
      const color = 0.179 + 0.226 * rand() + 0.096 * face;
      const pale = rand() > 0.848;
      if (primary)
        body.ball(
          root.toArray(),
          [width * 1.521, width * 1.416, width * 1.521],
          tint(color + 0.203),
          [0, 0, 0],
          7,
          5,
        );
      s.grid(large ? 7 : 5, large ? 6 : 4, (u, t, p, n) => {
        const radial =
          width *
          (0.176 + 0.824 * (1 - t ** 1.541)) *
          (1 + 0.045 * Math.sin(t * 74));
        n.copy(x)
          .multiplyScalar(Math.cos(tau * u))
          .addScaledVector(y, Math.sin(tau * u));
        p.copy(root)
          .addScaledVector(dir, length * t)
          .addScaledVector(n, radial);
        const value =
          color +
          0.153 * Math.cos(t * 9.711) +
          0.311 * ease(0.731, 1, t) +
          0.254 * Number(pale) * t;
        return tint(value).multiplyScalar(0.296 + 0.834 * t);
      });
    }
  }
  replaceDonor(source, body, { roughness: 0.71 });
  const spines = s.mesh({ roughness: 0.612, metalness: 0.082 });
  spines.name = "PurpleSpines";
  spines.castShadow = false;
  spines.frustumCulled = false;
  const time = { value: 0 };
  spines.material.onBeforeCompile = (shader) => {
    shader.uniforms.spineClock = time;
    shader.vertexShader =
      "uniform float spineClock;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
     #include <begin_vertex>
     float drift=spineClock+6.1*position.z+3.1*position.x;
     float f=uv.y*uv.y;
     transformed.x+=.018*f*sin(1.37*drift+3.*position.y);
     transformed.y+=.014*f*cos(1.08*drift+9.*position.y);
     transformed.z+=.017*f*sin(1.91*spineClock+5.1*position.x);
   `,
      );
  };
  source.add(spines);
  return {
    tick: (t) => {
      time.value = t;
    },
  };
}
