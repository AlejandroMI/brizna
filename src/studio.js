import { enrich } from "./wildlife";
import { tabby } from "./cat";
import { chameleon } from "./chameleon";
import { cutting, stems } from "./botany";
import { amphibian } from "./amphibian";
import { tint } from "./coat";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { specimen } from "./insects.js";
export const poses = {
  bumble: [0.16, -0.18, 0.19],
  bee: [-0.067, -0.12, 0.063],
  gecko: [-0.88, 1.26, -0.59],
  cat: [-0.66, 0.098],
  butterfly: [0.11, -0.28, -0.19],
  bat: [0.25, -0.81, -0.43],
  frog: [-0.69, 0.44],
  dog: [0.39, 0.16],
  ladybug: [-0.54, 0.56],
  rabbit: [0.4, 0.08],
  fox: [-0.42, 0.09],
  bird: [1.18, 0.117],
  turtle: [-0.59, 0.72],
  penguin: [0.39, 0.08],
  snail: [-0.66, 0.19],
  mushroom: [-0.34, 0.11],
  flower: [0.21, 0.13],
  dragonfly: [0.18, 0.16, -0.81],
};
import { extraPoses } from "./atlas";
Object.assign(poses, extraPoses, stems, {
  leopard: [-0.58, 0.11],
  pigeon: [0.96, 0.14],
  hedgehog: [-0.56, 0.21],
  swallow: [0.56, 0.52],
  kingfisher: [-0.56, 0.21],
  robin: [-0.56, 0.21],
  wasp: [-0.71, 0.89],
  crow: [-0.56, 0.21],
  seagull: [-0.56, 0.21],
  poppy: [-0.56, 0.21],
  dandelion: [0.68, 0.38],
  clover: [-0.56, 0.21],
  rose: [-0.56, 0.21],
  toad: [0.59, 0.34],
});
export const ids = Object.keys(poses);
let renderer, env;
function init() {
  renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  const pmrem = new T.PMREMGenerator(renderer);
  let room = new RoomEnvironment();
  env = pmrem.fromScene(room, 0.035).texture;
  pmrem.dispose();
  room.dispose();
}
export async function renderModel(id, host, still = false, coat = null) {
  let tick, model;
  if (id === "cat") ({ model, tick } = tabby(coat, still ? 870000 : 240000));
  else if (id === "chameleon") ({ model, tick } = chameleon());
  else if (["butterfly", "dragonfly", "flower", "bee", "bumble"].includes(id)) {
    const custom = specimen(id);
    model = custom.model;
    tick = custom.tick;
  } else if (stems[id]) model = cutting(id);
  else
    model = (await new GLTFLoader().loadAsync("models/" + id + ".glb")).scene;
  if (!host.isConnected) return;
  if (!renderer) init();
  const canvas = renderer.domElement,
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
  scene.environment = env;
  const light = new T.DirectionalLight(0xfff1de, 2.18);
  light.position.set(-4, 7, 4);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, {
    left: -2,
    right: 2,
    top: 2,
    bottom: -2,
    near: 0.2,
    far: 16,
  });
  light.shadow.normalBias = 0.006;
  light.shadow.bias = -0.00015;
  const rim = new T.DirectionalLight(0xedf6ff, 2.65);
  rim.position.set(3, 3, -4);
  scene.add(light, rim);
  if (stems[id] || ["cat", "frog", "turtle", "toad", "chameleon"].includes(id))
    scene.add(
      new T.HemisphereLight(
        0xfff9f0,
        0xffeee0,
        stems[id] ? 1.7 : id === "chameleon" ? 0.5 : 0.69,
      ),
    );
  const pivot = new T.Group();
  scene.add(pivot);
  pivot.add(model);
  model.traverse((o) => {
    if (o.isMesh) {
      if (id === "frog" || id === "toad") amphibian(o, id);
      if (coat && id !== "cat") tint(o, coat, id);
      o.castShadow = o.receiveShadow = !o.userData.noShadow;
      o.material.envMapIntensity = 0.77;
      if (o.material.map) o.material.map.anisotropy = 4;
    }
  });
  const animate = enrich(model, id);
  if (animate) {
    const baseTick = tick;
    tick = (time) => {
      baseTick?.(time);
      animate(time);
    };
  }
  const bound = new T.Box3().setFromObject(model, true);
  const scale = 2 / bound.getSize(new T.Vector3()).length();
  model.position.sub(bound.getCenter(new T.Vector3())).multiplyScalar(scale);
  model.scale.multiplyScalar(scale);
  camera.position.z = 6;
  // Preserve the artist's framing. Rotate an outer pivot in screen space,
  // so even a model authored sideways follows the direction of the finger.
  const orbit = new T.Group();
  scene.add(orbit);
  orbit.add(pivot);
  pivot.rotation.set(poses[id][1], poses[id][0], poses[id][2] || 0, "ZXY");
  const homeBox = new T.Box3().setFromObject(pivot, true);
  const homeSize = homeBox.getSize(new T.Vector3());
  const homeCenter = homeBox.getCenter(new T.Vector3());
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = T.MathUtils.clamp;
  const touches = new Map();
  // Cache a neutral-pose sample once. Tiny movements of wings, tails or
  // whiskers should not constantly refocus the viewer.
  const extent = [];
  if (!still)
    pivot.traverseVisible((node) => {
      const pos = node.geometry?.attributes.position;
      if (
        !node.isMesh ||
        !pos ||
        node.isInstancedMesh ||
        node.geometry.isInstancedBufferGeometry
      )
        return;
      const stride = Math.max(1, Math.floor(pos.count / 1400));
      const pt = new T.Vector3();
      for (let i = 0; i < pos.count; i += stride) {
        pt.fromBufferAttribute(pos, i)
          .applyMatrix4(node.matrixWorld)
          .sub(homeCenter);
        extent.push(pt.x, pt.y, pt.z);
      }
    });
  const matrix = new T.Matrix4(),
    center = new T.Vector3();
  let projected = 0,
    previousYaw,
    previousTilt,
    dirty = true;
  const background = host.closest("main");
  function fit() {
    if (yaw === previousYaw && tilt === previousTilt && projected)
      return projected;
    previousYaw = yaw;
    previousTilt = tilt;
    const a = matrix.makeRotationFromQuaternion(orbit.quaternion).elements;
    let size = 0;
    for (let i = 0; i < extent.length; i += 3) {
      const x = extent[i],
        y = extent[i + 1],
        z = extent[i + 2];
      size = Math.max(
        size,
        Math.abs(a[0] * x + a[4] * y + a[8] * z) / camera.right,
        Math.abs(a[1] * x + a[5] * y + a[9] * z),
      );
    }
    projected = Math.max(base, size * 1.065);
    return projected;
  }
  let yaw = 0,
    tilt = 0,
    zoom = 1,
    spin = 0,
    last = 0,
    frame,
    clock = 0,
    base = 1,
    panX = 0,
    panY = 0,
    lastTap,
    tapStart,
    isVisible = true;
  function reset() {
    yaw = tilt = spin = panX = panY = 0;
    zoom = 1;
    lastTap = null;
    dirty = true;
  }
  function resize() {
    const pixelScale = Math.min(
      devicePixelRatio,
      1600 / Math.max(host.clientHeight, host.clientWidth),
    );
    const width = still ? 750 : Math.round(host.clientWidth * pixelScale);
    const height = still ? 750 : Math.round(host.clientHeight * pixelScale);
    if (!width || !height) return;
    dirty = true;
    projected = 0;
    renderer.setSize(width, height, false);
    const ratio = width / height;
    base = Math.max(homeSize.y, homeSize.x / ratio) * 0.57;
    camera.left = -ratio;
    camera.right = ratio;
  }
  resize();
  const observer = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
  });
  if (!still) {
    observer.observe(host);
    visibility.observe(host);
  }
  function pair() {
    const [a, b] = touches.values();
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  function magnifyAt(value, from, to = from) {
    const rect = canvas.getBoundingClientRect();
    const next = clamp(value, 1, 4);
    const factor = next / zoom;
    const x = (from.x - rect.left) / rect.width - 0.5;
    const y = (from.y - rect.top) / rect.height - 0.5;
    const limit = (next - 1) / 2;
    panX = clamp(
      x - (x - panX) * factor + (to.x - from.x) / rect.width,
      -limit,
      limit,
    );
    panY = clamp(
      y - (y - panY) * factor + (to.y - from.y) / rect.height,
      -limit,
      limit,
    );
    zoom = next;
    dirty = true;
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || touches.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, e);
    tapStart = touches.size === 1 ? e : null;
    spin = 0;
  };
  canvas.onpointerup = (e) => {
    const prev = touches.get(e.pointerId);
    if (!prev) return;
    touches.delete(e.pointerId);
    if (e.timeStamp - prev.timeStamp > 70 || reduced) spin = 0;
    if (tapStart && e.timeStamp - tapStart.timeStamp < 280) {
      if (
        lastTap &&
        e.timeStamp - lastTap.timeStamp < 320 &&
        Math.hypot(e.x - lastTap.x, e.y - lastTap.y) < 30
      ) {
        magnifyAt(zoom > 1.1 ? 1 : 2.15, e);
        lastTap = null;
      } else lastTap = e;
    }
    tapStart = null;
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (touches.delete(e.pointerId)) {
      spin = 0;
      tapStart = lastTap = null;
    }
  };
  canvas.onwheel = (e) => {
    if (e.ctrlKey || host.closest(".expanded")) {
      e.preventDefault();
      magnifyAt(zoom * Math.exp(-e.deltaY * 0.006), e);
    }
  };
  canvas.onpointermove = (e) => {
    const prev = touches.get(e.pointerId);
    if (!prev) return;
    dirty = true;
    const before = touches.size === 2 ? pair() : null;
    touches.set(e.pointerId, e);
    if (tapStart && Math.hypot(tapStart.x - e.x, tapStart.y - e.y) > 6)
      tapStart = lastTap = null;
    if (before) {
      const after = pair();
      magnifyAt((zoom * after.dist) / before.dist, before, after);
    } else {
      const sensitivity =
        Math.PI /
        (Math.min(host.clientWidth, host.clientHeight) * Math.sqrt(zoom));
      const delta = (e.x - prev.x) * sensitivity;
      yaw += delta;
      tilt = clamp(tilt + (e.y - prev.y) * sensitivity, -1.54, 1.54);
      spin = clamp(
        (delta * 1000) / Math.max(8, e.timeStamp - prev.timeStamp),
        -3,
        3,
      );
    }
  };
  function draw(now) {
    if (!still) frame = requestAnimationFrame(draw);
    if (
      last &&
      !still &&
      (background?.inert ||
        ((!tick || reduced) && !dirty && Math.abs(spin) < 0.01))
    )
      return;
    if (
      now - last < (touches.size || Math.abs(spin) > 0.01 ? 14 : 31) ||
      ((!isVisible || document.hidden) && !still)
    )
      return;
    const dt = Math.min(0.05, (now - last) / 1000);
    clock += dt;
    last = now;
    if (!touches.size) {
      spin *= Math.exp(-13 * dt);
      yaw += spin * dt;
    }
    if (!reduced || still) tick?.(clock);
    if (Math.abs(spin) < 0.01) spin = 0;
    dirty = false;
    orbit.rotation.set(tilt, yaw, 0, "XYZ");
    // A fixed pivot prevents animated extremities from moving the camera.
    center.copy(homeCenter).applyQuaternion(orbit.quaternion);
    camera.zoom = zoom / fit();
    camera.position.set(
      center.x - (2 * panX * camera.right) / camera.zoom,
      center.y + (2 * panY) / camera.zoom,
      6,
    );
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  draw(100);
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    "Figura 3D. Arrastra para girar, pellizca o toca dos veces para ampliar.",
  );
  canvas.tabIndex = 0;
  canvas.onkeydown = (e) => {
    if (
      ![
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "+",
        "-",
        "Home",
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    dirty = true;
    spin = 0;
    const delta = e.shiftKey ? 0.4 : 0.16;
    if (e.key === "Home") reset();
    if (e.key === "ArrowLeft") yaw -= delta;
    if (e.key === "ArrowRight") yaw += delta;
    if (e.key === "ArrowUp") tilt = clamp(tilt - delta, -1.54, 1.54);
    if (e.key === "ArrowDown") tilt = clamp(tilt + delta, -1.54, 1.54);
    if (e.key === "+" || e.key === "-") {
      const r = canvas.getBoundingClientRect();
      magnifyAt(e.key === "+" ? zoom * 1.25 : zoom / 1.25, {
        x: r.x + r.width / 2,
        y: r.y + r.height / 2,
      });
    }
  };
  host.replaceChildren(canvas);
  return {
    reset,
    magnify() {
      const r = canvas.getBoundingClientRect();
      magnifyAt(zoom < 1.6 ? 1.7 : zoom < 2.5 ? 2.65 : 1, {
        x: r.x + r.width * 0.5,
        y: r.y + r.height * (id === "cat" ? 0.33 : 0.5),
      });
    },
    dispose() {
      observer.disconnect();
      visibility.disconnect();
      touches.clear();
      cancelAnimationFrame(frame);
      canvas.onpointermove =
        canvas.onpointerdown =
        canvas.onpointercancel =
        canvas.onlostpointercapture =
        canvas.onpointerup =
        canvas.onwheel =
        canvas.onkeydown =
          null;
      light.shadow.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          for (let v of Object.values(o.material))
            if (v?.isTexture) {
              v.dispose();
            }
          o.material.dispose();
        }
      });
      canvas.remove();
    },
  };
}
