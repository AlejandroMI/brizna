import { ease } from "./motion";

// Whisker pad origin X/Y, brow height and span. Eye centre, half separation,
// bare muzzle and cheek fur length for coats on the imported skulls.
export const faces = {
  tiger: { whiskers: [] },
  leopard: { whiskers: [-0.093, 0.261, 0.481, 1.012] },
  lion: {
    whiskers: [0, 0.345, 0.57, 1.04],
    eye: [0, 0.521, 0.082, 0.041],
    nose: 0.403,
    ruff: 0.05,
  },
  lynx: {
    whiskers: [0.061, 0.351, 0.55, 0.894],
    eye: [0.061, 0.5, 0.091, 0.044],
    nose: 0.392,
    ruff: 0.059,
  },
  cheetah: {
    whiskers: [0.116, 0.572, 0.775, 0.917],
    eye: [0.118, 0.735, 0.094, 0.043],
    nose: 0.624,
    ruff: 0.017,
  },
  fox: {
    whiskers: [0, 0.291, 0.465, 0.576],
    eye: [0, 0.436, 0.084, 0.034],
    nose: 0.321,
    ruff: 0.034,
  },
  wolf: {
    whiskers: [0, 0.287, 0.479, 0.639],
    eye: [0, 0.427, 0.063, 0.032],
    nose: 0.318,
    ruff: 0.046,
  },
  dog: {
    whiskers: [0, 0.502, 0.698, 0.686],
    eye: [0, 0.645, 0.092, 0.043],
    nose: 0.564,
    ruff: 0.023,
  },
};

export function muzzle(id, p, d, h) {
  const face = faces[id];
  const { x, y, z } = p;
  const [cx, ey, ex, r] = face.eye;
  const dx = x - cx,
    ax = Math.abs(dx);
  const weight = ease(0.366, 0.627, z) * ease(ey - 0.409, ey - 0.205, y);
  if (!weight) return h;
  const lion = id === "lion",
    lynx = id === "lynx",
    dog = id === "dog";
  const ear =
    ease(0.078, 0.181, ax) *
    ease(ey + 0.054, ey + 0.179, y) *
    ease(0.855, 0.729, z);
  const pad =
    ease(0.851, 0.907, z) *
    ease(face.nose + 0.099, face.nose + 0.018, y) *
    ease(face.nose - 0.146, face.nose - 0.103, y);
  const bare = ease(0.041, 0.078, ax);
  const sockets =
    ease(r * 1.41, r * 0.662, Math.hypot(ax - ex, (y - ey) * 1.32)) *
    ease(0.673, 0.753, z);
  const jaw = ease(face.nose - 0.056, face.nose - 0.14, y);
  const nape = ease(0.849, 0.543, z);
  const cheek = ease(0.079, 0.179, ax) * ease(ey + 0.066, ey - 0.075, y);
  const brow = ease(ey - 0.037, ey + 0.083, y) * ease(0.173, 0.072, ax);
  let length =
    0.011 +
    0.008 * brow +
    0.011 * jaw +
    0.012 * ear +
    face.ruff * Math.max(cheek, nape * 0.814);
  let X = dx * (7 - 3.31 * nape);
  let Y =
    -0.76 -
    0.86 * nape -
    1.11 * cheek -
    0.83 * jaw +
    ease(ey - 0.093, ey + 0.114, y) * 1.588;
  let Z = -1.118 + 0.339 * jaw + 0.875 * ear;
  if (lion) {
    const mane =
      ease(0.114, 0.216, ax) * ease(0.844, 0.742, z) +
      0.845 * ease(0.266, 0.066, y);
    length += 0.059 * Math.min(1, mane);
    Y -= 1.411 * mane;
  }
  if (lynx) {
    const tuft = ear * ease(0.742, 0.857, y);
    length += 0.041 * tuft;
    Y += tuft * 3.47 + ear * 1.38;
    X += tuft * dx * 1.737;
  }
  if (dog) {
    const fringe = ease(0.171, 0.266, ax);
    length += 0.019 * fringe;
    Y -= fringe * 1.98;
  } else Y += ear * 1.13;
  length *= (1 - sockets) * (1 - pad * (1 - 0.44 * bare));
  d.set(
    d.x * (1 - weight) + X * weight,
    d.y * (1 - weight) + Y * weight,
    d.z * (1 - weight) + Z * weight,
  );
  return h * (1 - weight) + length * weight;
}
