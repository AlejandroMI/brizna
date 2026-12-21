import { sculpt, gradient } from "./sculpt";
import { fibres } from "./fibres";
import { accessory } from "./bugKit";

export function beaver(source, spec) {
  // The original mesh ended in a cone. The flattened paddle continues the
  // rump and changes from suspended fur into overlapping dark scales.
  const s = sculpt(),
    bark = gradient(0x160f0c, 0x2a1c17, 0x46312a, 0x5d4637);
  const path = [
    [0, -0.536, -0.416],
    [0.013, -0.558, -0.566],
    [0.042, -0.588, -0.686],
    [0.101, -0.606, -0.835],
    [0.233, -0.621, -0.992],
    [0.388, -0.62, -1.092],
    [0.523, -0.613, -1.144],
    [0.617, -0.601, -1.171],
    [0.656, -0.59, -1.179],
  ];
  s.tube(
    path,
    [
      0.209, 0.168, 0.141, 0.174, 0.196, 0.216, 0.225, 0.225, 0.219, 0.213,
      0.194, 0.161, 0.123, 0.082, 0,
    ],
    (u, v) =>
      bark(
        0.287 +
          0.125 * Math.sin(13 * u + 16 * v) +
          0.074 * Math.sin(37 * u - 21 * v),
      ),
    { sides: 51, steps: 79, flatten: (t) => 0.239 + 0.38 * Math.exp(-t * 8) },
  );
  const tail = s.mesh({ roughness: 0.617 });
  tail.name = "Paddle";
  spec.r.bind(tail, (shader) => {
    shader.vertexShader =
      "varying vec3 paddle;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n paddle=position;",
      );
    shader.fragmentShader =
      "varying vec3 paddle;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
     #include <color_fragment>
     vec2 rows=paddle.xz*vec2(34.,39.);
     rows.y+=sin(.37*rows.x)+.075*sin(1.73*rows.x+rows.y);
     rows.x+=.51*mod(floor(rows.y),2.);
     vec2 cells=abs(fract(rows)-.5);
     float scute=1.-smoothstep(.392,.497,max(cells.x,cells.y)+.213*min(cells.x,cells.y));
     diffuseColor.rgb*=.49+.617*scute+.173*sin(29.*paddle.x+17.*paddle.z);
    `,
      );
  });
  source.add(tail);
  const inner = sculpt();
  inner.ball(
    [0, -0.421, 0.028],
    [0.337, 0.189, 0.246],
    0x1e1713,
    [0, 0, 0],
    32,
    21,
  );
  const belly = accessory(source, inner, spec, 0.81);
  const conf = {
    r: spec.r,
    count: 6300,
    width: 0.000931,
    length: 0.032,
    comb(p, d) {
      d.set(p.x, -1, -0.38);
      return 0.032;
    },
  };
  fibres(belly, "undercoat", conf, { glsl: "", extra() {} });
}
