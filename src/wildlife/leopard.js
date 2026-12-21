import { ease } from "./motion";
import { gradient, sculpt } from "./sculpt";
import { accessory } from "./bugKit";
import { fibres } from "./fibres";

export function leopard(source, spec) {
  const s = sculpt();
  const path = [
    [-0.109, 0.293, -0.831],
    [-0.095, 0.286, -0.958],
    [-0.064, 0.243, -1.043],
    [0.008, 0.112, -1.101],
    [0.099, -0.078, -1.136],
    [0.208, -0.259, -1.163],
    [0.351, -0.345, -1.148],
    [0.508, -0.35, -1.075],
    [0.646, -0.299, -1.004],
    [0.718, -0.216, -0.984],
    [0.732, -0.163, -1.007],
    [0.727, -0.144, -1.018],
  ];
  const ink = gradient(
    0x17130e,
    0x211810,
    0x885327,
    0xc89452,
    0xe5ca99,
    0xffefcf,
  );
  const tau = Math.PI * 2;
  s.tube(
    path,
    [
      0.117, 0.106, 0.066, 0.059, 0.054, 0.049, 0.048, 0.048, 0.046, 0.048,
      0.048, 0.048, 0.047, 0.046, 0.045, 0.044, 0.032, 0,
    ],
    (u, v) => {
      const a = tau * u;
      const flecks =
        Math.sin(77 * v + 0.714 * Math.sin(a * 3)) + Math.cos(a * 4 + 11 * v);
      const bars = Math.sin(
        82 * v + 0.657 * Math.cos(a * 3 + 4 * v) + 0.152 * Math.sin(5 * a),
      );
      const dark =
        ease(0.53, 0.829, flecks) * (1 - ease(0.347, 0.557, v)) +
        ease(0.197, -0.233, bars) * ease(0.347, 0.557, v);
      const tone = 0.602 + 0.14 * Math.sin(a) + 0.21 * ease(0.641, 0.811, v);
      return ink(
        Math.min(
          1,
          tone * (1 - 0.921 * dark * ease(0.949, 0.909, v)) +
            0.18 * ease(0.929, 0.97, v),
        ),
      );
    },
    { sides: 33, steps: 147 },
  );
  const tail = accessory(source, s, spec, 0.81);
  const conf = {
    r: spec.r,
    count: 11800,
    width: 0.000812,
    length: 0.012,
    comb(p, d) {
      d.set(1, -0.563, -0.58);
      return 0.012;
    },
  };
  fibres(tail, "leopardTail", conf, { glsl: "", extra() {} });
}
