import { randomStream } from "./motion";
import { sculpt, gradient } from "./sculpt";
import { locate } from "./eyes";
import { accessory } from "./bugKit";

// Whiskers grow in staggered rows on each mystacial pad. Brow whiskers are
// shorter and arc upwards. One rigid attachment at the root of each strand.
export function whiskers(
  source,
  spec,
  center = 0,
  pad = 0.274,
  brow = 0.493,
  scale = 1,
) {
  const s = sculpt(),
    rand = randomStream(3784),
    jitter = () => rand() - 0.5;
  const path = (p, side, length) => [
    p.x + side * length[0],
    p.y + length[1],
    p.z + length[2],
  ];
  const ivory = gradient(0x57311d, 0xc0ad8e, 0xfff4e3, 0xf6e8d9);
  const white = (u, v) => ivory(Math.min(1, 1.87 * v + 0.09));
  for (const side of [-1, 1]) {
    for (let j = 0; j < (scale < 0.76 ? 10 : 20); j++) {
      const row = Math.floor(j / 7);
      const x = (0.037 + 0.0074 * (j % 7) + 0.003 * row) * scale;
      const y =
        pad +
        (0.011 * row + 0.004 * (x - 0.039) ** 2 * 1000 + 0.004 * jitter()) *
          scale;
      const hit = locate(source, side, center + side * x, y, false);
      if (!hit) continue;
      const a = hit.point;
      const angle = 0.016 * (row - 1) + 0.044 * jitter();
      const length = (0.093 + 0.099 * rand() + 0.39 * (x - 0.037)) * scale;
      const curl = 0.038 + 0.11 * (0.06 - x) + 0.043 * jitter();
      const tilt = 0.79 * (0.06 - x) + 0.039 * jitter();
      const wide = (0.00052 + 0.0004 * rand()) * Math.min(1, scale + 0.094);
      s.tube(
        [
          path(a, side, [-0.002, 0, -0.002]),
          path(a, side, [0.029, angle * 0.39 - 0.002, 0.025 + 0.31 * tilt]),
          path(a, side, [length * 0.463, angle - 0.006, 0.038 + 0.986 * tilt]),
          path(a, side, [length, angle * 1.63 - curl, 0.068 + 1.86 * tilt]),
        ],
        [wide, wide * 0.74, wide * 0.46, 0],
        white,
        { sides: 5, steps: 14 },
      );
    }
    for (let j = 0; j < (scale < 0.76 ? 3 : 6); j++) {
      const x = 0.083 + rand() * 0.054;
      const hit = locate(
        source,
        side,
        center + side * x * scale,
        brow + 0.027 * rand() * scale,
        false,
      );
      if (!hit) continue;
      const a = hit.point;
      const width = 0.027 + 0.073 * rand(),
        height = 0.032 + rand() * 0.048;
      s.tube(
        [
          path(a, side, [0, 0, -0.001]),
          path(a, side, [width * 0.36, height * 0.71, 0.043]),
          path(a, side, [width, height, 0.044 + 0.035 * jitter()]),
        ],
        [0.00054, 0.00034, 0],
        white,
        { sides: 4, steps: 11 },
      );
    }
  }
  accessory(source, s, spec, 0.738);
}
