import * as T from "three";

export const clamp = (t) => Math.max(0, Math.min(1, t));
export function ease(a, b, x) {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}
export function randomStream(seed = 1) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function identity(id) {
  let h = 9271;
  for (let i = 0; i < id.length; i++)
    h = (Math.imul(h, 31) + id.charCodeAt(i)) >>> 0;
  return h;
}

// Short changes of attention separated by still holds. Intervals, targets and
// settling times are independently seeded per species, not frame-rate dependent.
export function attention(id, pace = 1, alert = false) {
  const random = randomStream(identity(id));
  const steps = [];
  let t = 0;
  for (let i = 0; i < 37; i++) {
    const to = i % 5 === 4 ? 0 : random() * 2 - 1;
    const length =
      i === 0 ? 0.34 : 0.44 + random() ** 1.5 * (alert ? 1.42 : 2.55);
    const travel = (alert ? 0.1 : 0.22) + random() * (alert ? 0.14 : 0.43);
    const step = {
      t,
      travel,
      to,
      pitch: (random() - 0.51) * 1.38,
      roll: (random() - 0.5) * 1.72,
    };
    steps.push(step);
    t += travel + length;
  }
  steps[0].to = 0;
  steps[0].pitch = 0;
  steps[0].roll = 0;
  steps[steps.length - 1].to = 0;
  steps[steps.length - 1].pitch = 0;
  steps[steps.length - 1].roll = 0;
  const look = new T.Vector3();
  return (seconds) => {
    const time = (seconds * pace) % t;
    let i = steps.length - 1;
    while (i > 0 && time < steps[i].t) i--;
    const next = steps[i],
      prev = steps[Math.max(0, i - 1)],
      phase = (time - next.t) / next.travel;
    const mix =
      ease(0, 1, phase) +
      0.055 * ease(0.62, 1, phase) * (1 - ease(1, 1.58, phase));
    return look.set(
      prev.to + (next.to - prev.to) * mix,
      prev.pitch + (next.pitch - prev.pitch) * mix,
      prev.roll + (next.roll - prev.roll) * mix,
    );
  };
}

export function bell(t, period, width) {
  const k = ((t % period) + period) % period;
  return k >= width ? 0 : Math.sin((k / width) * Math.PI) ** 2;
}

// Four weighted relative transforms, shared by the body, appendages, strands
// and depth pass. Skinning happens on the GPU. Rest topology remains intact.
export const rigVertex = `
 attribute vec4 jointWeights;
 uniform mat4 posesWild[4];
 vec3 bendWild(vec3 p,float w){
   vec4 q=vec4(p,w);
   return p + (posesWild[0]*q).xyz*jointWeights.x
            + (posesWild[1]*q).xyz*jointWeights.y
            + (posesWild[2]*q).xyz*jointWeights.z
            + (posesWild[3]*q).xyz*jointWeights.w;
 }
`;

export function rig(weights, key) {
  const transforms = Array.from({ length: 4 }, () =>
    new T.Matrix4().multiplyScalar(0),
  );
  const uniform = { value: transforms };
  const euler = new T.Euler(),
    vec = new T.Vector3();
  function set(
    i,
    pivot,
    rx = 0,
    ry = 0,
    rz = 0,
    x = 0,
    y = 0,
    z = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    const m = transforms[i];
    m.makeRotationFromEuler(euler.set(rx, ry, rz, "YXZ"));
    m.scale(vec.set(sx, sy, sz));
    vec.set(...pivot).applyMatrix4(m);
    m.setPosition(
      pivot[0] - vec.x + x,
      pivot[1] - vec.y + y,
      pivot[2] - vec.z + z,
    );
    const e = m.elements;
    e[0]--;
    e[5]--;
    e[10]--;
    e[15] = 0;
  }
  function prepare(geometry) {
    const p = geometry.attributes.position;
    const joint = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      weights(p.getX(i), p.getY(i), p.getZ(i), joint, i * 4);
    }
    geometry.setAttribute("jointWeights", new T.BufferAttribute(joint, 4));
    return joint;
  }
  function wire(material, paint, depth) {
    const hook = material.onBeforeCompile,
      prior = material.customProgramCacheKey();
    material.customProgramCacheKey = () =>
      prior + "-wild-" + key + (depth ? "-depth" : "");
    material.onBeforeCompile = (shader, renderer) => {
      hook.call(material, shader, renderer);
      shader.uniforms.posesWild = uniform;
      shader.vertexShader =
        rigVertex +
        shader.vertexShader
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n transformed=bendWild(transformed,1.);",
          )
          .replace(
            "#include <beginnormal_vertex>",
            "#include <beginnormal_vertex>\n objectNormal=normalize(bendWild(objectNormal,0.));",
          );
      if (!depth && paint) paint(shader);
    };
    material.needsUpdate = true;
  }
  function bind(mesh, paint) {
    const joint = prepare(mesh.geometry);
    wire(mesh.material, paint, false);
    if (mesh.castShadow) {
      const depth = new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
      });
      wire(depth, null, true);
      mesh.customDepthMaterial = depth;
      mesh.material.addEventListener("dispose", () => depth.dispose());
    }
    return joint;
  }
  return { set, bind, prepare, uniform, weights };
}
