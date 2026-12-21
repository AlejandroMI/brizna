import { attention, bell, identity, ease, rig } from "./motion";
import { sculpt } from "./sculpt";
import { accessory, antenna, leg, mirrored } from "./bugKit";

const joints = {
  // head pivot Z, Y, direction along Z, tempo, side reach, feeler threshold
  ant: [0.338, 0.208, 1, 1.66, 0.214, 0.581],
  tick: [0.283, 0.017, 1, 0.671, 0.199, 0.522],
  weevil: [0.249, 0.108, 1, 0.916, 0.221, 0.523],
  beetle: [0.178, 0.072, 1, 0.836, 0.317, 0.543],
  ladybug: [0.556, -0.027, 1, 1.074, 0.167, 0.806],
  hopper: [0.456, 0.09, 1, 1.196, 0.195, 0.684],
  cricket: [-0.226, -0.093, -1, 1.283, 0.183, 0.264],
  cicada: [-0.415, 0.476, -1, 0.876, 0.287, 0.639],
  cockroach: [-0.183, 0.153, -1, 1.391, 0.166, 0.345],
  mantis: [0.334, 0.521, 1, 0.869, 0.164, 0.51],
  scorpion: [0.241, -0.546, 1, 0.782, 0.236, 0.297],
};
function repair(source, id, spec) {
  const s = sculpt();
  if (id === "cricket" || id === "ladybug") {
    // Remove floating pairs of antenna tips, then build one continuous pair.
    const g = source.geometry,
      p = g.attributes.position,
      ix = g.index.array;
    const keep = [];
    for (let j = 0; j < ix.length; j += 3) {
      const a = ix[j],
        b = ix[j + 1],
        c = ix[j + 2];
      const y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3;
      const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
      const x = Math.abs((p.getX(a) + p.getX(b) + p.getX(c)) / 3);
      if (
        id === "cricket"
          ? y > 0.19
          : z > 0.879 && x > 0.087 && Math.abs(y + 0.117) < 0.013
      )
        continue;
      keep.push(a, b, c);
    }
    g.setIndex(keep);
  }
  for (const sign of [-1, 1]) {
    const mirror = (pts) => mirrored(sign, pts);
    switch (id) {
      case "mantis": {
        // Connect the raptorial forelegs and complete the rear walking pair.
        s.tube(
          mirror([
            [0.194, 0.468, 0.332],
            [0.206, 0.384, 0.422],
            [0.238, 0.377, 0.561],
            [0.262, 0.431, 0.621],
          ]),
          [0.031, 0.028, 0.029, 0.023],
          0x315c25,
        );
        leg(
          s,
          mirror([
            [0.039, -0.223, 0.081],
            [0.177, -0.272, -0.084],
            [0.455, -0.215, -0.346],
            [0.633, -0.886, -0.543],
            [0.73, -0.927, -0.598],
          ]),
          0.03,
          [0x192413, 0x365427, 0x4d772e, 0x23431d],
          4,
        );
        antenna(
          s,
          mirror([
            [0.047, 0.653, 0.421],
            [0.082, 0.718, 0.488],
            [0.156, 0.874, 0.531],
            [0.244, 0.932, 0.632],
          ]),
          0.0095,
        );
        break;
      }
      case "cicada": {
        leg(
          s,
          mirror([
            [0.134, 0.239, -0.417],
            [0.287, 0.196, -0.424],
            [0.398, 0.343, -0.369],
            [0.529, 0.285, -0.669],
            [0.614, 0.372, -0.728],
          ]),
          0.026,
          [0x33231a, 0x715237, 0xb69758, 0x382517],
          3,
        );
        break;
      }
      case "cockroach": {
        s.tube(
          mirror([
            [0.087, 0.077, -0.192],
            [0.202, 0.074, -0.261],
            [0.281, 0.061, -0.352],
          ]),
          [0.034, 0.024, 0.021],
          0x4b1f12,
        );
        leg(
          s,
          mirror([
            [0.123, -0.071, -0.125],
            [0.261, -0.133, -0.177],
            [0.354, -0.023, -0.082],
            [0.578, -0.164, -0.236],
            [0.697, -0.232, -0.276],
          ]),
          0.038,
          [0x38140a, 0x8a341f, 0x661d11, 0x26130f],
          6,
        );
        break;
      }
      case "hopper": {
        s.tube(
          mirror([
            [0.111, -0.206, 0.048],
            [0.19, -0.258, 0.035],
            [0.257, -0.267, -0.038],
          ]),
          [0.065, 0.058, 0.045],
          0x47612e,
        );

        break;
      }
      case "scorpion": {
        s.tube(
          mirror([
            [0.141, -0.48, 0.207],
            [0.297, -0.423, 0.176],
            [0.437, -0.491, 0.234],
            [0.469, -0.563, 0.233],
          ]),
          [0.043, 0.056, 0.043, 0.037],
          0x925f21,
        );
        leg(
          s,
          mirror([
            [0.163, -0.43, -0.202],
            [0.279, -0.458, -0.39],
            [0.389, -0.389, -0.549],
            [0.518, -0.799, -0.653],
            [0.559, -0.83, -0.732],
          ]),
          0.048,
          [0x582e10, 0xa46c31, 0xc4903c, 0x60351b],
          2,
        );
        break;
      }
      case "cricket": {
        antenna(
          s,
          mirror([
            [0.038, 0.106, -0.385],
            [0.086, 0.278, -0.438],
            [0.211, 0.577, -0.566],
            [0.376, 0.865, -0.652],
            [0.574, 0.951, -0.703],
          ]),
          0.014,
          [0x351e0c, 0x805227, 0x442917],
        );
        break;
      }
      case "ladybug": {
        antenna(
          s,
          mirror([
            [0.064, -0.048, 0.796],
            [0.108, 0.014, 0.877],
            [0.162, 0.041, 0.989],
            [0.243, 0.016, 1.04],
          ]),
          0.016,
          [0x09090a, 0x221f1c, 0x171312],
          true,
        );
        break;
      }
      case "beetle": {
        antenna(
          s,
          mirror([
            [0.129, 0.134, 0.45],
            [0.219, 0.121, 0.524],
            [0.302, 0.104, 0.578],
            [0.392, 0.112, 0.592],
          ]),
          0.015,
          [0x130c09, 0x4c221e, 0x27100d],
          true,
        );
        break;
      }
    }
  }
  accessory(source, s, spec, 0.58);
}

function chitin(source, id) {
  source.material.roughness =
    {
      tick: 0.531,
      ant: 0.431,
      beetle: 0.467,
      ladybug: 0.424,
      hopper: 0.647,
      scorpion: 0.733,
    }[id] || 0.544;
  const adjust =
    {
      ladybug: `
    float head=smoothstep(.446,.631,z)*(1.-smoothstep(.028,.172,y));
    float cheek=smoothstep(.117,.243,abs(x))*smoothstep(.578,.642,z)*(1.-smoothstep(.732,.831,z));
    float milk=smoothstep(.034,.12,y)+.25;
    c=mix(c,vec3(.764,.719,.612),head*cheek*milk*.861);
    c*=vec3(1.,.876,.726);
   `,
      beetle: `
    float line=1.-smoothstep(.004,.012,abs(x));
    float shell=(1.-smoothstep(-.226,-.073,z))*smoothstep(-.236,-.083,y);
    c*=1.-.729*shell*line;
    c*=1.+shell*(.13*sin(241.*x+6.*z)+.082*grain);
   `,
      ant: `
    float abdomen=1.-smoothstep(-.44,-.202,z);
    c=mix(c,c*vec3(1.7,1.26,1.04)+vec3(.006,.003,.001),.75);
    c*=1.-.586*abdomen*smoothstep(.707,.976,cos(z*49.-4.*y+5.1*abs(x)));
   `,
      tick: `
    float dotty=smoothstep(.37,.809,cos(74.*z+3.*sin(18.*x))*sin(48.*x+5.*y));
    c*=1.-.329*dotty;
    c*=1.+.054*sin(167.*z+2.*sin(43.*x));
   `,
      scorpion: `
    float sting=smoothstep(.397,.665,y)*smoothstep(.052,.211,z);
    float bands=.466*sin(63.*z+13.*abs(x))+.377*sin(43.*y+sin(34.*x)*2.);
    c*=vec3(.79,.711,.568)*(.937+.22*bands+.116*grain);
    c=mix(c,c*vec3(.217,.086,.038),sting);
   `,
      cicada: `
    float wings=smoothstep(.08,.229,abs(x))*smoothstep(-.394,.321,z);
    float veins=smoothstep(.931,.996,cos(117.*x+9.*z+5.*y+2.*sin(z*13.)));
    float crossways=smoothstep(.961,.999,cos(81.*z+24.*x+3.*sin(49.*x)));
    c*=1.-wings*max(veins,crossways)*.661;
   `,
      cockroach: `
    float abdomen=smoothstep(.023,.281,z);
    c*=vec3(.713,.872,.691)*(.882+.191*abs(sin(211.*x+6.*z)));
    c*=1.-.683*abdomen*(1.-smoothstep(.006,.022,abs(x)));
   `,
      mantis: `
    float green=smoothstep(.021,.116,c.g-c.r);
    c*=1.+green*(.073*sin(163.*x+41.*y+2.*sin(z*24.))+.16*grain);
    c+=green*vec3(.018,.031,.004);
   `,
      weevil: `
    c*=.976+.217*grain;
    c*=1.-.611*(1.-smoothstep(.002,.016,abs(x)))*(1.-smoothstep(.012,.115,z));
   `,
      cricket: `
    c*=vec3(.843,.739,.647);
    c*=.943+.151*grain;
   `,
      hopper: `
    c*=1.+.155*grain;
    c*=1.-.417*smoothstep(.491,.966,sin(42.*z+31.*y)*cos(93.*x+11.*y));
   `,
    }[id] || "";
  return (shader) => {
    shader.vertexShader =
      "varying vec3 restBug;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrestBug=position;",
      );
    shader.fragmentShader =
      "varying vec3 restBug;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
       #include <map_fragment>
       {
        float x=restBug.x,y=restBug.y,z=restBug.z;
        float grain=cos(431.*x+137.*y)*sin(349.*z+233.*y);
        vec3 c=diffuseColor.rgb;
        ${adjust}
        diffuseColor.rgb=c*(.988+grain*.103);
       }
     `,
      );
  };
}

export function arthropod(source, id) {
  const profile = joints[id];
  if (!profile) return;
  const [z0, y0, sign, pace, reach, tip] = profile;
  const mantis = id === "mantis",
    beetle = id === "beetle",
    scorpion = id === "scorpion",
    tick = id === "tick";
  const headPivot = [0, y0, z0],
    anchor = [0, y0 + 0.061, z0 + 0.086 * sign],
    abdomen = [0, y0 - 0.127, -0.11 * sign];
  const r = rig((x, y, z, j, k) => {
    const u = sign * z,
      a = Math.abs(x);
    let head =
      ease(z0 * sign - 0.061, z0 * sign + 0.176, u) *
      ease(reach + 0.226, reach, a);
    let whisker = ease(tip - 0.036, tip + 0.216, u);
    let back = ease(-0.023, -0.538, u) * ease(0.615, 0.293, a);
    if (mantis) {
      head = ease(0.462, 0.644, y) * ease(0.242, 0.109, a);
      whisker = ease(0.073, 0.242, a) * ease(0.291, 0.441, y);
      back = ease(-0.057, -0.59, z);
    } else if (beetle) {
      whisker *= ease(-0.09, 0.202, y) * ease(0.066, 0.216, a);
    } else if (scorpion) {
      head = ease(0.206, 0.44, z) * ease(0.387, 0.185, a);
      whisker = ease(0.286, 0.638, a) * ease(0.132, 0.376, z);
      back = ease(-0.372, 0.27, y);
    } else if (tick) {
      whisker *= ease(0.096, 0.287, a);
      head *= ease(0.107, 0.044, a);
    } else if (id === "cicada") {
      head *= ease(0.129, 0.463, y);
      whisker = ease(0.268, 0.443, a) * ease(0.344, 0.638, y);
      back *= ease(0.041, 0.183, a);
    } else if (id === "cockroach" || id === "cricket") {
      const h = id === "cockroach" ? 0.31 : 0.136;
      head = ease(h - 0.247, h - 0.072, y) * ease(reach + 0.114, reach, a);
      whisker = ease(h, h + 0.357, y);
      back = ease(0.028, -0.487, y) * ease(0.36, 0.266, a);
    } else if (id === "hopper") {
      whisker *= ease(0.172, 0.356, y);
    } else if (id === "ladybug") {
      whisker *= ease(-0.106, -0.008, y);
    }
    if (id === "ant") whisker *= ease(0.059, 0.243, y);
    if (id === "weevil") whisker *= ease(0.049, 0.111, a);
    j[k] = head;
    j[k + 1] = x < 0 ? whisker : 0;
    j[k + 2] = x >= 0 ? whisker : 0;
    j[k + 3] = back;
  }, id);
  const glance = attention(id, pace, true);
  const seed = (identity(id) % 633) * 0.014;
  const left = [-0.126, y0, z0],
    right = [0.126, y0, z0];
  const stinger = [0, -0.477, -0.615];
  const swing = mantis ? 0.161 : scorpion ? 0.118 : beetle ? 0.182 : 0.234;
  function animate(time) {
    const t = time * pace,
      w = t + seed;
    const look = glance(time);
    const scout = bell(w, 3.892, 1.71) + 0.313 * bell(w - 1.955, 3.892, 0.639);
    const rest = bell(w + 0.51, 4.797, 0.481);
    const f = 0.151 + 0.814 * scout;
    const breath = Math.sin(w * 3.546 + 0.527 * Math.sin(t * 1.873));
    const a = mantis ? 0.458 : tick ? 0.089 : scorpion ? 0.053 : 0.184;
    r.set(
      0,
      headPivot,
      look.y * 0.126,
      look.x * a,
      look.z * 0.061,
      0,
      0.005 * breath,
      0,
    );
    const pinch = beetle || scorpion;
    for (const side of [-1, 1]) {
      const phase = w * 5.64 + side * 0.746 + 0.436 * Math.sin(w * 1.341);
      const probe = swing * (0.31 + f) * Math.sin(phase);
      const yaw = pinch
        ? -0.208 * side * rest
        : 0.182 * side * (0.21 + f) * Math.cos(phase * 0.634);
      r.set(
        side < 0 ? 1 : 2,
        pinch || mantis ? (side < 0 ? left : right) : anchor,
        pinch ? 0.135 * scout : probe,
        yaw,
        mantis ? 0.224 * side * rest : 0.094 * side * f * Math.sin(w * 4.77),
      );
    }
    if (scorpion)
      r.set(
        3,
        stinger,
        0.087 * Math.sin(w * 1.34) + 0.097 * scout,
        0.077 * look.x,
        0.104 * look.z,
      );
    else
      r.set(
        3,
        abdomen,
        0.029 * breath,
        0.019 * look.x,
        0,
        0,
        0.006 * breath,
        0,
        1 + 0.013 * breath,
        1 + 0.011 * breath,
        1,
      );
  }
  const spec = { r, tick: animate };
  repair(source, id, spec);
  r.bind(source, chitin(source, id));
  return spec;
}
