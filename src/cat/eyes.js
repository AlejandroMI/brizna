import * as T from "three";

// Iris pigment. Fibres fork into fine, broken rays around an irregular amber collarette.
function pigment(green) {
  const W = 512,
    data = new Uint8Array(W * W * 4);
  let seed = 9034;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const noise = Float32Array.from({ length: 2048 }, rand);
  const sn = (i) => {
    const a = Math.floor(i),
      x = i - a;
    return (
      noise[a & 2047] +
      (noise[(a + 1) & 2047] - noise[a & 2047]) * x * x * (3 - 2 * x)
    );
  };
  const smooth = (t) => (
    (t = Math.min(1, Math.max(0, t))),
    t * t * (3 - 2 * t)
  );
  for (let i = 0; i < W; i++)
    for (let j = 0; j < W; j++) {
      const x = ((j + 0.5) / W) * 2 - 1,
        y = ((i + 0.5) / W) * 2 - 1,
        r = Math.hypot(x, y);
      const a = Math.atan2(y, x) / (Math.PI * 2) + 0.5;
      const p =
        a +
        0.021 * (sn(43 * a) - 0.5) * Math.sin(7 * r) +
        0.0035 * (sn(87 * a) - 0.5) * Math.sin(16 * r);
      const crypt = sn(71 * p) * 0.52 + sn(177 * p) * 0.36 + sn(314 * p) * 0.12;
      const ray = 0.49 * sn(281 * p) + 0.31 * sn(492 * p) + 0.2 * sn(807 * p);
      const border = 0.484 + 0.217 * (crypt - 0.5) + 0.094 * (sn(a * 23) - 0.5);
      const collar = smooth((border - r + 0.058) * 10);
      const fleck = sn(119 * p + 5 * r) * sn(315 * a - 3 * r);
      const base =
        (0.49 +
          0.48 * crypt +
          0.47 * ray +
          0.17 * (sn(a * 31) - 0.5) +
          0.31 * (rand() - 0.5) +
          0.11 * (sn(281 * p + 15 * r) - 0.5)) *
        (1 - 0.16 * Math.exp(-((r - border) ** 2) * 1960)) *
        (1 - 0.73 * smooth((fleck - 0.55) * 5));
      const k = 4 * (i * W + j);
      data[k] = Math.min(
        255,
        base * ((green ? 123 : 145) + 22 * collar + 16 * sn(p * 22)),
      );
      data[k + 1] = Math.min(
        255,
        base * ((green ? 168 : 157) - 12 * collar + 20 * sn(p * 16)),
      );
      data[k + 2] = Math.min(
        255,
        base * ((green ? 121 : 104) - 19 * collar + 21 * sn(p * 26)),
      );
      data[k + 3] = 255;
    }
  const tex = new T.DataTexture(data, W, W);
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const vertexShader = `
varying vec3 n;
varying vec2 coord;
varying vec3 pole;
varying vec2 actual;
uniform float signX;
void main(){
 actual=vec2(signX*position.x-.19,position.y-1.58)*12.1;
 vec2 slope=vec2(signX*(actual.x*.82+.13),actual.y*.87);
 n=normalMatrix*vec3(slope,sqrt(max(.05,1.-dot(slope,slope))));
 coord=uv;
 pole=normalMatrix*vec3(signX*.17,0.,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
varying vec3 n;
varying vec3 pole;
varying vec2 actual;
varying vec2 coord;
uniform float signX;
uniform sampler2D fibres;
uniform vec2 gaze;
uniform float dilation;
uniform float closure;
float lightBox(vec2 p, vec2 dimensions, float edge){
 vec2 a=abs(p)/dimensions;
 return 1.-smoothstep(1.-edge,1.+edge,pow(pow(a.x,4.)+pow(a.y,4.),.25));
}
void main(){
 vec3 N=normalize(n);
 vec2 p=coord;
 float rim=length(p);
 vec2 q=vec2(actual.x+.064,actual.y-.024);
 q-=(normalize(pole).xy*.081+gaze)*vec2(signX,1.);
 float r=length(q);
 mat2 turn=mat2(.96,-.28*signX,.28*signX,.96);
 vec3 iris=texture2D(fibres,.5+turn*q*.5).rgb;
 float pupil=length(vec2(q.x*1.992/dilation,q.y))+.173*abs(q.x)+1.62*q.x*q.x*q.y*q.y;
 float blur=max(.009,.75*fwidth(pupil));
 float opening=smoothstep(.564-blur,.564+blur,pupil);
 iris*=mix(vec3(.51,.387,.255),vec3(1.),smoothstep(.55,.711,pupil));
 float shade=(1.-.937*smoothstep(-.45,.74,p.y))*(1.-.94*smoothstep(.75,1.,rim));
 iris*=mix(.06,1.,1.-smoothstep(.693,.954,r));
 iris*=mix(vec3(1.,.85,.56),vec3(1.,.943,.812),smoothstep(.24,.76,r));
 vec3 color=mix(vec3(.002,.003,.004),iris*.89*shade,opening);
 float fresnel=pow(1.-clamp(N.z,0.,1.),3.);
 vec3 sky=vec3(.019,.028,.049)*smoothstep(-.044,.55,N.y)*(.18+.82*smoothstep(-.8,.4,N.x));
 color+=sky+vec3(.021,.038,.061)*fresnel;
 vec2 k=(N.xy-vec2(-.312,.191));
 k=mat2(.97,.24,-.24,.97)*k;
 float pane=lightBox(k,vec2(.066,.06),.36)*(1.-.68*lightBox(k+vec2(.002,0.),vec2(.008,.11),.41));
 float spot=1.-smoothstep(.017,.027,length(k-vec2(.103,-.041)));
 color+=vec3(.82,.93,1.)*(pane*1.6+spot*1.15+.084*exp(-dot(k,k)*47.));
 color+=vec3(.7,.82,.84)*.118*lightBox(N.xy-vec2(-.341,.224),vec2(.211,.143),.96);
 color+=vec3(.95,.83,.62)*.085*exp(-1200.*pow(abs(N.y+.435-.29*N.x*N.x),2.))*exp(-11.*pow(abs(N.x-.34),2.));
 color*=1.-.82*smoothstep(.94,1.,rim);
 color*=1.-.67*smoothstep(.62-1.5*closure,1.08-1.5*closure,p.y);
 color*=.62+.38*smoothstep(.0,.45,normalize(pole).z);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// Single parametrisation for both the wet surface and the travelling lids.
// The iris never scales or flattens when the cat blinks.
function surface(s, u, v, dz, out) {
  const x = 0.082 * u;
  const r2 = u * u + v * v;
  const up = Math.max(0, v),
    down = Math.max(0, -v);
  const y =
    0.061 *
      v *
      (1 -
        0.147 * u * u -
        0.123 * u * v -
        0.06 * up +
        0.042 * down +
        0.028 * s) +
    0.012 * u +
    0.002 * u * u;
  const z =
    0.722 -
    0.03 * r2 -
    0.48 * x * (0.47 + 0.53 * r2) +
    dz -
    0.007 * up * up +
    0.003 * down * down;
  return out.set(s * (0.19 + x), 1.58 + y, z);
}

// Short fur lies across the eyelids. A softer lighting lobe than the
// underlying cornea avoids shiny hemispheres when the eyes are shut.
function lidMaterial() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `
      varying vec3 dye;
      varying vec2 coord;
      varying vec2 light;
      void main(){
        dye=color;
        coord=uv;
        light=(normalMatrix*vec3(sign(position.x)*.31,0.,.951)).xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 dye;
      varying vec2 coord;
      varying vec2 light;
      float hash(vec2 p) {
        vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      void main(){
        vec2 p=vec2(11.*coord.x,39.*coord.y + 13.*coord.x);
        vec2 f=fract(p);
        vec2 i=floor(p);
        f=f*f*(3.-2.*f);
        float thread=mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                         mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
        float grain=hash(floor(coord*vec2(71.,36.)));
        vec3 albedo=dye*(.079+1.22*thread+.511*grain);
        albedo*=1.-.55*smoothstep(.53,1.,abs(coord.x));
        float diffuse=.58+.336*clamp(-light.x+.5*light.y+.32,0.,1.);
        gl_FragColor=vec4(albedo*diffuse,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function eyelid(s, upper, color, mat) {
  const segments = 44,
    rows = 10,
    stride = segments + 1;
  const geometry = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(
    new Float32Array(stride * (rows + 1) * 3),
    3,
  );
  vertices.setUsage(T.DynamicDrawUsage);
  const colors = [],
    indices = [],
    samples = [],
    uv = [];
  const point = new T.Vector3(),
    edge = new T.Color(0x261811);
  const mesh = new T.Mesh(geometry, mat);
  mesh.userData.noShadow = true;
  const dir = upper ? 1 : -1;
  const shade = color.clone().multiplyScalar(upper ? 0.92 : 1.03);
  for (let i = 0; i <= segments; i++) {
    const a = (Math.PI * i) / segments;
    samples.push([-Math.cos(a), Math.sin(a)]);
  }
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= segments; i++) {
      const n = j * stride + i;
      const c = edge.clone().lerp(shade, T.MathUtils.smoothstep(j, 0.45, 2.44));
      uv.push(samples[i][0], (dir * j) / rows);
      colors.push(c.r, c.g, c.b);
      if (i && j)
        indices.push(n - stride - 1, n - stride, n, n - stride - 1, n, n - 1);
    }
  }
  geometry.setAttribute("position", vertices);
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  // Only a few hundred vertices change during a blink. All buffers are
  // reused and remain idle while the eye is open.
  function slide(amount) {
    mesh.visible = amount > 0.004;
    if (!mesh.visible) return;
    for (let j = 0; j <= rows; j++) {
      const t = 1 - j / rows;
      const depth = 0.0024 + 0.0013 * Math.sin(Math.PI * t);
      for (let i = 0; i <= segments; i++) {
        const [u, h] = samples[i];
        const closed = h * (-0.064 + 0.073 * u - dir * 0.014);
        const v =
          dir * h * (1 - amount * t + 0.47 * amount * (1 - t)) +
          closed * amount * t;
        const x = u * (1 + 0.13 * amount);
        const lip = Math.max(0, x * x + v * v - 1);
        surface(s, x, v, depth + (0.044 + 0.019 * x) * lip, point);
        vertices.setXYZ(j * stride + i, point.x, point.y, point.z);
      }
    }
    vertices.needsUpdate = true;
  }
  // Provide bounds for the studio's neutral framing, even when hidden.
  slide(1);
  slide(0);
  return { mesh, slide };
}

// Average a strip immediately around each eye after the coat has been
// sampled. On a calico the two lids can belong to different colour patches.
function lidColor(head, s, upper) {
  const { position, color } = head.geometry.attributes;
  const tone = new T.Color(0),
    sample = new T.Color();
  let n = 0;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) * s,
      y = position.getY(i);
    if (position.getZ(i) < 0.56 || Math.abs(x - 0.19) > 0.048) continue;
    if (Math.abs(y - (upper ? 1.674 : 1.49)) > 0.022) continue;
    tone.add(sample.fromBufferAttribute(color, i));
    n++;
  }
  return tone.multiplyScalar(1 / Math.max(1, n));
}

export function eyes(head, green = false) {
  const group = new T.Group(),
    tex = pigment(green);
  const controls = {
    gaze: { value: new T.Vector2() },
    closure: { value: 0 },
    dilation: { value: green ? 1.26 : 1 },
  };
  const lids = [];
  const skin = lidMaterial();
  const point = new T.Vector3();
  const lidMat = new T.MeshStandardMaterial({
    roughness: 0.55,
    vertexColors: true,
    side: T.DoubleSide,
  });
  for (const s of [-1, 1]) {
    const eyeMat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...controls, signX: { value: s }, fibres: { value: tex } },
    });
    eyeMat.map = tex;
    for (const upper of [true, false]) {
      const { mesh, slide } = eyelid(s, upper, lidColor(head, s, upper), skin);
      group.add(mesh);
      lids.push(slide);
    }
    // Free rim follows the sloping facial surface, then turns back under the fur.
    function make(rings, profile, mat) {
      const positions = [],
        indices = [],
        uv = [],
        colors = [],
        steps = 96;
      for (let j = 0; j <= rings; j++)
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2,
            x = Math.cos(a),
            y = Math.sin(a);
          const [r, dz, color] = profile(j / rings, x, y, j);
          surface(s, x * r, y * r, dz, point);
          positions.push(point.x, point.y, point.z);
          uv.push(x * r, y * r);
          if (color) colors.push(color.r, color.g, color.b);
          if (i && j) {
            const d = j * (steps + 1) + i,
              a = d - steps - 2,
              b = a + 1,
              c = d - 1;
            if (s === 1) indices.push(a, c, d, a, d, b);
            else indices.push(a, d, c, a, b, d);
          }
        }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      if (colors.length)
        g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      group.add(new T.Mesh(g, mat));
    }
    make(22, (t) => [t, 0], eyeMat);
    make(
      6,
      (t, x, y, j) => {
        const top = Math.max(0, y),
          inner = Math.max(0, -x) ** 18,
          outer = Math.max(0, x) ** 18;
        const width = 0.064 + 0.081 * top + 0.111 * inner + 0.074 * outer;
        const off = [-0.004, 0.001, 0.003, 0.003, 0.001, -0.008, -0.036][j];
        const r = 1 + width * [-0.16, -0.1, 0.2, 0.51, 0.85, 1.16, 1.33][j];
        const c = new T.Color(
          [
            0x1f130f, 0x271c15, 0x322118, 0x33231a, 0x5b412f, 0x855033,
            0x49301c,
          ][j],
        );
        c.lerp(
          new T.Color(0x734537),
          inner * (0.36 + 0.32 * Math.sin(Math.PI * t)),
        );
        return [
          r,
          off + 0.026 * (r * r - 1) + 0.48 * 0.082 * x * r * 0.53 * (r * r - 1),
          c,
        ];
      },
      lidMat,
    );
  }
  return {
    model: group,
    update(closure, x, y, dilation) {
      controls.gaze.value.set(x, y);
      controls.dilation.value = dilation * (green ? 1.26 : 1);
      if (controls.closure.value !== closure) {
        controls.closure.value = closure;
        for (const slide of lids) slide(closure);
      }
    },
  };
}
