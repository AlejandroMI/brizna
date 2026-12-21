import * as T from "three";
import { randomStream, ease } from "./motion";
import { gradient, sculpt, replaceDonor } from "./sculpt";

const tau = Math.PI * 2;
const pulse = `
 uniform float tideClock;
 vec3 current(vec3 p){
   float t=tideClock;
   float trailing=max(.237-p.y,0.);
   float phase=t*3.247-.55*sin(t*1.41)-1.882*trailing;
   float rise=.046*sin(phase-.614)+.036*sin(t*1.72);
   float radius=length(p.xz);
   float wave=.5+.5*sin(phase-.764*radius);
   float contract=wave*wave*(1.9-.9*wave);
   p.xz*=1.+(.05-.211*contract)*smoothstep(.047,.69,radius);
   p.y+=rise+.089*contract*smoothstep(.04,.578,p.y);
   p.x+=.107*trailing*sin(phase*.546+2.4*p.z)+.063*trailing*trailing;
   p.z+=.123*trailing*cos(phase*.46+2.71*p.x);
   return p;
 }
`;
function soft(material, clock) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tideClock = clock;
    shader.vertexShader =
      pulse +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed=current(transformed);",
      );
  };
}

function rim(a, theta, p, n) {
  const r = Math.sin(theta);
  const wave = 0.032 * Math.sin(8 * a) + 0.009 * Math.sin(32 * a);
  const edge = ease(0.63, 1.66, theta);
  const length = (0.836 + wave * edge) * r;
  const y =
    0.171 +
    0.564 * Math.cos(theta) +
    edge * (0.023 * Math.cos(8 * a) + 0.014 * Math.sin(22 * a)) +
    0.073 * Math.sin(a) * r;
  p.set(length * Math.cos(a), y, length * Math.sin(a));
  n.set(r * Math.cos(a), 1.473 * Math.cos(theta), r * Math.sin(a));
}
function mantle(source, clock) {
  const s = sculpt();
  s.grid(192, 48, (u, v, p, n) => {
    rim(u * tau, 1.71 * v, p, n);
    return 0xffffff;
  });
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { tideClock: clock },
    vertexShader:
      pulse +
      `
    varying vec3 facing;
    varying vec2 field;
    void main(){
      vec3 p=current(position);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      facing=normalize(normalMatrix*normal);
      field=uv;
    }
   `,
    fragmentShader: `
    varying vec3 facing;
    varying vec2 field;
    void main(){
      vec3 n=normalize(facing);
      float angle=6.283185*field.x,r=field.y;
      float edge=pow(1.-abs(n.z),2.65);
      vec3 key=normalize(vec3(-.41,.63,1.));
      float sheen=pow(max(0.,dot(key,n)),54.);
      float stripe=sin(8.*angle+1.57*cos(5.2*r)*sin(4.*angle));
      float channel=1.-smoothstep(.017,.103,abs(stripe));
      float vein=abs(sin(34.*angle+2.2*sin(21.*r+7.*angle)+.74*sin(31.*angle+9.*r)));
      float net=smoothstep(.944,.989,vein)*smoothstep(.469,.887,r);
      float canal=max(channel*smoothstep(.134,.438,r),net*.584);
      float lip=smoothstep(.886,1.,r);
      float dust=sin(175.*angle+114.*r)*cos(218.*r+11.*angle);
      vec3 jade=vec3(.029,.24,.477);
      vec3 violet=vec3(.392,.149,.68);
      vec3 pearl=vec3(.797,.919,.998);
      vec3 c=mix(jade,violet,.341+.283*cos(6.*r+2.*angle));
      c=mix(c,pearl,.421*abs(n.y)+.221*abs(n.x)+.067*dust);
      c=mix(c,vec3(.586,.877,1.),canal*.769);
      c=mix(c,vec3(.344,.244,.712),lip*.744);
      c+=vec3(.817,.937,1.)*(1.14*sheen+.146*edge);
      float alpha=.229+.427*edge+.227*lip+.182*sheen+.163*canal+.024*dust;
      gl_FragColor=vec4(c,clamp(alpha,.03,.87));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
   `,
  });
  const body = new T.Mesh(s.geometry(), mat);
  body.name = "TranslucentBell";
  body.renderOrder = 5;
  body.frustumCulled = false;
  body.userData.noShadow = true;
  source.add(body);
}

function organs() {
  const s = sculpt(),
    color = gradient(0x743c7e, 0xc081cc, 0xf5c1de, 0xa863ab);
  // Four folded horseshoe-shaped gonads, visible through the translucent bell.
  for (let k = 0; k < 4; k++) {
    const a = (k * tau) / 4 + 0.421;
    const curve = [];
    for (let j = 0; j <= 32; j++) {
      const t = (j / 32 - 0.5) * 5.31;
      const r = 0.233 + 0.126 * Math.cos(t);
      const cross = 0.14 * Math.sin(t);
      curve.push([
        r * Math.cos(a) - cross * Math.sin(a),
        0.487 - 0.066 * Math.cos(t) + 0.022 * Math.sin(6 * t),
        r * Math.sin(a) + cross * Math.cos(a),
      ]);
    }
    s.tube(
      curve,
      [0.017, 0.041, 0.045, 0.04, 0.019],
      (u, v) =>
        color(0.536 + 0.327 * Math.sin(132 * v) + 0.146 * Math.cos(12 * u)),
      { steps: 104, sides: 10 },
    );
  }
  for (let k = 0; k < 24; k++) {
    const a = (k * tau) / 24;
    const end = new T.Vector3(),
      n = new T.Vector3();
    rim(a, 1.67, end, n);
    s.tube(
      [
        [0.143 * Math.cos(a), 0.31, 0.143 * Math.sin(a)],
        [
          0.441 * Math.cos(a + 0.064 * Math.sin(k)),
          0.394,
          0.441 * Math.sin(a + 0.064 * Math.sin(k)),
        ],
        [end.x * 0.803, 0.291, end.z * 0.803],
        end.toArray(),
      ],
      [0.008, 0.005, 0.002, 0.001],
      0x8e9dc9,
      { sides: 6, steps: 21 },
    );
  }
  s.ball([0, 0.31, 0], [0.231, 0.119, 0.225], 0xd797d3, [0, 0, 0], 33, 18);
  return s;
}
function arms(source, clock) {
  const s = sculpt();
  const palette = gradient(0x523e99, 0x956fd2, 0xecabd1, 0xe2cef3, 0xf4edef);
  for (let i = 0; i < 4; i++) {
    const base = (i * tau) / 4 + 0.51;
    for (let side of [-1, 1]) {
      s.grid(17, 197, (u, v, p, n) => {
        const a = base + 2.76 * v + 0.237 * Math.sin(v * 9.7 + i);
        const frill = Math.sin(
          77 * v + 1.36 * Math.sin(v * 21 + i) + 0.516 * u,
        );
        const ripple = Math.cos(37 * v + 0.927 * Math.cos(13 * v));
        const length = 0.983 + 0.106 * Math.sin(3.43 * i);
        const width =
          (0.058 + 0.061 * Math.sin(Math.PI * v) + 0.019 * ripple) *
          (1 - v ** 2) *
          u;
        const splay = side * width;
        const r =
          0.079 + 0.076 * Math.sin(Math.PI * v) + 0.114 * v + 0.032 * frill * u;
        p.set(
          r * Math.cos(a) - splay * Math.sin(a),
          0.348 - length * v + 0.009 * u * frill,
          r * Math.sin(a) + splay * Math.cos(a),
        );
        n.set(Math.cos(a), frill * 0.709, Math.sin(a));
        return palette(0.257 + 0.373 * u + 0.123 * frill + 0.113 * ripple);
      });
    }
  }
  const m = new T.Mesh(
    s.geometry(),
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.601,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  soft(m.material, clock);
  m.castShadow = m.receiveShadow = false;
  m.renderOrder = 2;
  m.name = "FourOralArms";
  source.add(m);
}
function fringe(source, clock) {
  const s = sculpt(),
    rand = randomStream(471);
  const pearl = gradient(0x6158a6, 0x9d8bce, 0xc6c7f1, 0x9693c3);
  const p = new T.Vector3(),
    n = new T.Vector3();
  for (let j = 0; j < 263; j++) {
    const a = (tau * (j + rand() * 0.23)) / 263;
    rim(a, 1.703, p, n);
    const length = 0.043 + rand() ** 3 * 0.202 + 0.017 * Math.cos(8 * a);
    const axis = [],
      w = 0.00156 + 0.00191 * rand();
    for (let k = 0; k < 6; k++) {
      const t = k / 5;
      const u = a + 0.027 * t * Math.sin(5.1 * t + j);
      const r =
        Math.hypot(p.x, p.z) -
        0.046 * t +
        0.023 * t * Math.sin(7 * t + 1.443 * j);
      axis.push([Math.cos(u) * r, p.y - t * length, Math.sin(u) * r]);
    }
    s.tube(axis, [w, w * 0.846, w * 0.482, 0.00032], pearl(rand()), {
      steps: 10,
      sides: 4,
    });
  }
  const m = s.mesh({
    roughness: 0.431,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.546,
    depthWrite: false,
  });
  m.material.forceSinglePass = true;
  soft(m.material, clock);
  m.renderOrder = 3;
  m.castShadow = m.receiveShadow = false;
  m.name = "FineFringe";
  source.add(m);
}
export function jelly(source) {
  const time = { value: 0 };
  replaceDonor(source, organs(), {
    roughness: 0.371,
    transparent: true,
    opacity: 0.693,
    depthWrite: false,
    side: T.DoubleSide,
  });
  source.castShadow = source.receiveShadow = false;
  source.material.forceSinglePass = true;
  source.frustumCulled = false;
  source.renderOrder = 1;
  soft(source.material, time);
  mantle(source, time);
  fringe(source, time);
  arms(source, time);
  return {
    tick: (t) => {
      time.value = t;
    },
  };
}
