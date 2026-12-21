import { locate } from "./eyes";
import { attention, bell, identity, ease, randomStream, rig } from "./motion";
import { sculpt, gradient } from "./sculpt";
import { accessory, mirrored } from "./bugKit";

const eyes = {
  whale: [0.457, 0.141, 0.017, 0.813, 0x563119],
  orca: [0.737, -0.271, 0.016, 0.886, 0x35261c],
  fish: [0.652, 0.177, 0.054, 0.962, 0xd78f32],
  shark: [0.776, 0.014, 0.017, 0.807, 0x39211b],
  ray: [0.593, 0.087, 0.021, 0.887, 0x675228],
};
const effects = {
  orca: `
    float white=smoothstep(.087,.45,c.g);
    c=mix(c*vec3(.513,.548,.657),c*vec3(1.055,1.121,1.158),white);
    float belly=(1.-smoothstep(-.444,-.343,y))*(1.-smoothstep(.067,.186,abs(x)));
    c=mix(c,vec3(.646,.71,.693),.931*belly);
 `,
  whale: `
    float throat=smoothstep(.024,.493,z)*(1.-smoothstep(-.052,.057,y));
    float vents=cos(137.*x+7.*sin(4.41*z)+8.*y);
    float pleat=smoothstep(.326,.832,vents);
    c=mix(c,vec3(.296,.343,.375)*(.883-.393*pleat),.789*throat);
    float frost=smoothstep(.361,.61,abs(x));
    float patchy=sin(21.*z+2.*sin(17.*x))*sin(36.*y+3.*sin(25.*z));
    c=mix(c,vec3(.682,.708,.743),frost*smoothstep(-.549,.93,patchy)*.443);
    c*=1.+grain*.156;
 `,
  shark: `
    float flanks=smoothstep(.133,.217,abs(x));
    float gills=(1.-smoothstep(.094,.139,abs(y-.046)))*flanks;
    float start=.433+.071*y-.81*y*y;
    float slits=0.;
    for(int k=0;k<5;k++){
      float end=start-.044*float(k);
      slits=max(slits,1.-smoothstep(.003,.008,abs(z-end)));
    }
    c*=vec3(.883,.967,1.024);
    c*=1.-.716*slits*gills;
    c*=1.+grain*.051;
 `,
  ray: `
    float pigment=sin(25.*x+1.6*sin(8.*z))*cos(31.*z+1.7*sin(17.*x));
    float mottled=sin(11.*x+6.*z)*sin(21.*z+4.*x);
    float dorsal=smoothstep(-.54,.318,seaNorm.y);
    vec3 shell=c*vec3(.83,.842,.846)*(1.+.223*mottled+.094*grain);
    shell=mix(shell,vec3(.488,.382,.246),.506*smoothstep(.872,.968,pigment));
    vec3 belly=vec3(.621,.583,.491)*(.942+.053*grain+.062*mottled);
    float ax=abs(x);
    float face=1.-smoothstep(.088,.123,ax);
    float mouth=1.-smoothstep(.006,.017,abs(z-.492+1.43*x*x));
    float nostril=length((vec2(ax,z)-vec2(.064,.544))/vec2(.017,.01));
    float slits=0.;
    for(int j=0;j<5;j++){
      float t=float(j);
      float side=ax-(.181-.009*t);
      float gap=abs(z-.364+.053*t+.63*side+5.33*side*side);
      slits=max(slits,(1.-smoothstep(.002,.009,gap))*(1.-smoothstep(.041,.062,abs(side))));
    }
    belly*=1.-.736*max(max(face*mouth,1.-smoothstep(.51,1.2,nostril)),slits);
    c=mix(belly,shell,dorsal);
 `,
  fish: `
    float mid=smoothstep(-.654,-.456,z)*(1.-smoothstep(.329,.476,z))*smoothstep(.033,.152,abs(x));
    vec2 grid=vec2(z*25.-.144*cos(8.*y),y*30.);
    grid.y+=.5*mod(floor(grid.x),2.);
    vec2 along=fract(grid)-.5;
    float crest=length(along*vec2(.816,1.));
    float overlap=smoothstep(.319,.529,crest);
    float depth=1.+.113*along.x+.191*along.y-.218*overlap;
    float glint=smoothstep(.136,.477,along.y)*smoothstep(.187,.479,crest);
    c=mix(c,c*depth+vec3(.023,.055,.064)*glint,mid);
    c*=1.+.048*grain;
 `,
  star: `
    float radius=length(vec2(x,y));
    float a=atan(x,y),spoke=cos(5.*a);
    float pores=sin(195.*x+sin(93.*y))*cos(185.*y+sin(93.*x));
    float patchy=sin(41.*x+1.5*sin(18.*y))*cos(34.*y+1.7*sin(13.*x));
    c*=vec3(1.063,.837,.672)*(1.+.165*pores+.124*grain);
    c=mix(c,vec3(.863,.487,.187),.738*smoothstep(.73,.967,patchy+.26*grain));
    float groove=(1.-smoothstep(-.015,.043,z))*smoothstep(.837,.991,spoke);
    c=mix(c,vec3(.935,.678,.39)*(1.+.139*pores),.78*groove);
 `,
  crab: `
    float axle=sin(94.*x+19.*z+1.9*sin(28.*y))*cos(137.*z+73.*y);
    float spots=sin(32.*x+42.*z+2.*sin(19.*y))*cos(56.*z+2.*sin(17.*x));
    float top=smoothstep(-.069,.298,y);
    c*=vec3(.817,.768,.621)*(.939+.126*grain+.113*axle);
    c*=1.-.529*smoothstep(.413,.829,spots)*top;
    c=mix(c,vec3(.894,.375,.145),smoothstep(.579,.923,axle)*.28);
    float bottom=(1.-smoothstep(-.31,-.116,y))*(1.-smoothstep(.13,.317,abs(x)));
    c=mix(c,vec3(.715,.458,.227),bottom*.58);
 `,
};
function oceanFinish(source, id) {
  source.material.roughness = {
    crab: 0.488,
    star: 0.819,
    fish: 0.393,
    orca: 0.375,
    whale: 0.467,
    shark: 0.446,
    ray: 0.579,
  }[id];
  return (shader) => {
    shader.vertexShader =
      "varying vec3 seaRest,seaNorm;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n seaRest=position;seaNorm=normal;",
      );
    shader.fragmentShader =
      "varying vec3 seaRest,seaNorm;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
       #include <map_fragment>
       {
        float x=seaRest.x,y=seaRest.y,z=seaRest.z;
        float grain=cos(424.*x+163.*y)*sin(299.*z+263.*y+sin(141.*x));
        vec3 c=diffuseColor.rgb;
        ${effects[id]}
        diffuseColor.rgb=c;
       }
     `,
      );
    if (id === "fish")
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     float sheen=pow(max(0.,1.-abs(normal.z)),1.44);
     outgoingLight+=sheen*vec3(.013,.079,.077)*(.616+.329*normal.y);
     #include <opaque_fragment>
   `,
      );
  };
}
function prepare(source, id) {
  const g = source.geometry,
    p = g.attributes.position;
  const arm = id === "star",
    ray = id === "ray",
    orca = id === "orca",
    whale = id === "whale";
  if (!arm && !ray && !orca && !whale) return;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (ray) {
      if (z < -0.491) {
        const w = ease(-0.515, -0.784, z);
        const t = ease(-0.562, -0.939, z);
        z -= 0.674 * w;
        y = y * (1 - 0.933 * w) + 0.061 * t * Math.sin(5.413 * z);
        x *= 1 - 0.43 * t;
        x += 0.193 * w * Math.sin(-2.79 * z);
      }
      x *= 1.264;
    }
    if (arm) {
      z *= z < 0 ? 0.294 : 0.53;
      if (z < -0.102) z = -0.102 + 0.083 * (z + 0.102);
    }
    if (orca) x *= 1 + 0.168 * ease(0.187, 0.409, Math.abs(x));
    if (whale) {
      const fin = ease(0.241, 0.441, Math.abs(x)) * ease(-0.52, -0.216, z);
      x *= 1 + 0.306 * fin;
      z -= 0.187 * fin;
      y += 0.043 * fin;
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeBoundingSphere();
  g.computeBoundingBox();
  g.computeVertexNormals();
}
function crab(source) {
  const s = sculpt();
  for (const sign of [-1, 1]) {
    const mirror = (pts) => mirrored(sign, pts);
    s.tube(
      mirror([
        [0.159, -0.173, 0.179],
        [0.424, -0.131, 0.263],
        [0.671, -0.129, 0.341],
        [0.694, -0.221, 0.344],
      ]),
      [0.067, 0.072, 0.054, 0.039],
      0x98391f,
      { sides: 13, steps: 24 },
    );
    s.tube(
      mirror([
        [0.123, 0.067, 0.381],
        [0.154, 0.121, 0.453],
        [0.169, 0.149, 0.48],
      ]),
      [0.037, 0.034, 0.029],
      0x8c321a,
    );
    s.ball([sign * 0.171, 0.152, 0.49], [0.034, 0.033, 0.031], 0x191519);
    for (let j = 0; j < 7; j++) {
      const x = 0.398 - 0.019 * j,
        y = 0.116 + 0.009 * j,
        z = 0.184 - 0.078 * j;
      s.tube(
        mirror([
          [x - 0.09, y, z],
          [x + 0.017, y + 0.036, z],
          [x + 0.044, y + 0.051, z - 0.018],
        ]),
        [0.034, 0.019, 0],
        0xaf4422,
        { sides: 7, steps: 4 },
      );
    }
  }
  const r = rig((x, y, z, w, k) => {
    const a = Math.abs(x);
    const claw =
      ease(0.17, 0.457, a) * ease(-0.068, 0.217, y) * ease(0.123, 0.433, z);
    w[k] = x < 0 ? claw : 0;
    w[k + 1] = x >= 0 ? claw : 0;
    w[k + 2] = ease(0.218, 0.529, y) * ease(0.551, 0.322, a);
    w[k + 3] = ease(-0.193, -0.402, y) * ease(0.517, 0.743, a);
  }, "crab");
  const left = [-0.268, -0.095, 0.27],
    right = [0.268, -0.095, 0.27],
    claw = [0, 0.29, 0.519],
    body = [0, -0.076, 0];
  function tick(t) {
    for (const side of [-1, 1]) {
      const w = t + side * 1.082;
      const lift = bell(w, 4.817, 1.623);
      r.set(
        side < 0 ? 0 : 1,
        side < 0 ? left : right,
        -0.154 * lift + 0.034 * Math.cos(t * 2.7),
        0.136 * side * lift,
        side * 0.091 * lift,
      );
    }
    const snap =
      bell(t - 0.812, 3.763, 0.344) + 0.614 * bell(t - 1.228, 3.763, 0.244);
    r.set(
      2,
      claw,
      0,
      0,
      0,
      0,
      -0.031 * snap,
      0,
      1 + 0.11 * snap,
      1 - 0.328 * snap,
      1,
    );
    r.set(3, body, 0.026 * Math.sin(t * 5.7), 0, 0.017 * Math.cos(t * 4.641));
  }
  const spec = { r, tick };
  accessory(source, s, spec, 0.511);
  return spec;
}
function star(source) {
  const s = sculpt(),
    rand = randomStream(417),
    color = gradient(0xa4391a, 0xe67b36, 0xfab464, 0xf4ddae);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    for (let j = 0; j < 26; j++) {
      const t = (j + 0.595) / 27;
      for (const side of [-1, 1]) {
        const r = 0.134 + 0.676 * t;
        const theta = a + side * (0.064 + 0.026 * rand());
        const x = Math.sin(theta) * r,
          y = Math.cos(theta) * r;
        const root = locate(source, 1, x, y, false, true);
        if (!root) continue;
        const z = root.point.z;
        s.tube(
          [
            [x, y, z + 0.006],
            [x, y, z - 0.007],
            [x * 0.996, y * 0.998, z - 0.023],
          ],
          [0.009, 0.008, 0.006],
          (u, v) => color(0.43 + 0.531 * v),
          { sides: 6, steps: 5 },
        );
      }
    }
  }
  const r = rig((x, y, z, w, k) => {
    w[k] = ease(0.273, 0.844, y);
    w[k + 1] = ease(0.306, 0.877, x);
    w[k + 2] = ease(-0.306, -0.877, x);
    w[k + 3] = ease(-0.29, -0.727, y);
  }, "star");
  const top = [0, 0.26, 0],
    left = [-0.294, 0, 0],
    right = [0.294, 0, 0],
    bottom = [0, -0.281, 0];
  function tick(t) {
    r.set(0, top, 0.058 * Math.sin(t * 1.54) + 0.266 * bell(t, 6.91, 2.38));
    r.set(1, right, 0, -0.129 * Math.sin(t * 1.37), 0.019 * Math.cos(0.92 * t));
    r.set(
      2,
      left,
      0,
      0.117 * Math.sin(t * 1.53 + 0.617),
      -0.023 * Math.sin(t * 0.73),
    );
    r.set(
      3,
      bottom,
      -0.071 * Math.sin(t * 1.273 + 0.87),
      0.037 * Math.cos(t * 1.749),
    );
  }
  const spec = { r, tick };
  accessory(source, s, spec, 0.828);
  return spec;
}
function swimmer(id) {
  const cetacean = id === "orca" || id === "whale",
    ray = id === "ray",
    fish = id === "fish";
  const r = rig((x, y, z, w, k) => {
    const a = Math.abs(x);
    w[k] = 1;
    if (ray) {
      w[k + 1] = ease(0.126, 0.614, a) * ease(0.174, -0.37, z);
      w[k + 2] = ease(0.118, 0.763, a) * ease(-0.25, 0.331, z);
      w[k + 3] = ease(-0.375, -1.23, z);
    } else {
      w[k + 1] = ease(0.122, -0.604, z);
      w[k + 2] = ease(-0.321, -0.793, z);
      let fins =
        ease(0.19, 0.317, a) * ease(-0.228, 0.122, z) * ease(0.562, 0.312, z);
      if (id === "whale")
        fins = ease(0.246, 0.568, a) * ease(-0.571, -0.313, z);
      if (id === "shark") fins *= ease(0.074, -0.218, y);
      w[k + 3] = fins;
    }
  }, id);
  const mid = [0, 0, 0],
    peduncle = [0, 0, -0.552],
    body = [0, 0, 0.217];
  const glance = attention(id, fish ? 0.93 : 0.538, false);
  const tempo = fish ? 5.945 : ray ? 2.45 : cetacean ? 1.983 : 3.164;
  const seed = (identity(id) % 511) * 0.017;
  function tick(time) {
    const t = time * tempo + seed;
    const look = glance(time);
    const drift =
      0.611 * Math.sin(0.861 * time) + 0.447 * Math.sin(0.253 * time);
    const phase = t + 0.419 * Math.sin(0.926 * time);
    const activity = 0.614 + 0.439 * bell(time + seed, 5.4, 3.627);
    r.set(
      0,
      mid,
      0.043 * drift,
      0.088 * look.x + 0.022 * Math.sin(t),
      0.046 * look.z,
      0.03 * drift,
      0.036 * Math.sin(time * 1.213),
      0,
    );
    if (ray) {
      r.set(
        1,
        body,
        0,
        0,
        0,
        0,
        0.143 * Math.sin(phase - 0.65),
        0,
        1 - 0.039 * Math.sin(phase) ** 2,
        1,
        1,
      );
      r.set(
        2,
        body,
        0,
        0,
        0,
        0,
        0.213 * Math.sin(phase + 0.361),
        0,
        1 - 0.041 * Math.sin(phase) ** 2,
        1,
        1,
      );
      r.set(
        3,
        peduncle,
        -0.183 * Math.sin(phase - 0.941),
        0.151 * Math.sin(0.77 * t),
        0,
      );
    } else {
      const flex = 0.198 * activity * Math.sin(phase),
        flip = 0.381 * activity * Math.sin(phase - 1.337);
      if (cetacean) {
        r.set(1, mid, flex);
        r.set(2, peduncle, flip);
        r.set(
          3,
          body,
          -0.109 * Math.cos(t),
          0,
          0,
          0,
          0.085 * Math.sin(phase + 0.737),
          0,
        );
      } else {
        r.set(1, mid, 0, flex);
        r.set(2, peduncle, 0, flip);
        const paddle = Math.sin(t * (fish ? 1.82 : 0.681));
        r.set(
          3,
          body,
          0.078 * paddle,
          0,
          0,
          0,
          0.031 * paddle,
          0,
          1 + (fish ? 0.171 : 0.051) * paddle,
          1,
          1,
        );
      }
    }
  }
  return {
    r,
    tick,
    eyes: eyes[id],
    pupil: fish ? 0.612 : 0.752,
    lateral: true,
    noBlink: true,
  };
}
export function ocean(source, id) {
  if (!effects[id]) return;
  prepare(source, id);
  const spec =
    id === "crab" ? crab(source) : id === "star" ? star(source) : swimmer(id);
  spec.r.bind(source, oceanFinish(source, id));
  return spec;
}
