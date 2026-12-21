import * as T from "three";
import { identity, randomStream } from "./motion";

// Native endpoints of the folded wing measured from the side. The ordered
// rows below run from the exposed primaries back up to the shoulder.
const fields = {
  bird: [-0.427, -0.324, 0.424, 0.346, 0.305],
  magpie: [-0.432, -0.264, 0.471, 0.406, 0.25],
  jay: [-0.518, -0.372, 0.411, 0.209, 0.257],
  eagle: [-0.502, -0.417, 0.426, 0.308, 0.342],
  owl: [-0.441, -0.652, 0.266, 0.206, 0.261],
  parrot: [-0.365, -0.366, 0.328, 0.465, 0.302],
  toucan: [-0.716, -0.45, -0.242, 0.151, 0.277],
  pigeon: [-0.648, -0.437, 0.456, 0.136, 0.273],
  robin: [-0.392, -0.382, 0.346, 0.312, 0.294],
  crow: [-0.637, -0.397, 0.426, 0.245, 0.258],
  swan: [-0.899, -0.644, 0.325, -0.493, 0.235],
  goose: [-0.82, -0.074, 0.304, 0.007, 0.264],
  duck: [-0.762, -0.203, 0.282, 0.043, 0.221],
  rooster: [-0.101, -0.247, 0.496, 0.044, 0.197],
  hen: [-0.425, -0.139, 0.466, 0.084, 0.257],
  vulture: [-0.59, -0.309, 0.309, 0.472, 0.356],
  ostrich: [-0.371, -0.117, 0.341, 0.164, 0.214],
  seagull: [-0.817, 0.063, 0.389, 0.136, 0.222],
  flamingo: [-0.437, -0.048, 0.226, 0.255, 0.162],
  heron: [-0.497, -0.176, 0.176, 0.313, 0.165],
  pelican: [-0.795, -0.46, 0.245, 0.005, 0.235],
  stork: [-0.446, -0.235, 0.258, 0.234, 0.192],
  kingfisher: [-0.689, -0.374, 0.041, 0.392, 0.331],
};
function format(x) {
  return x.toFixed(5);
}
function featherTile(rand, barred) {
  const sprite = document.createElement("canvas");
  sprite.width = 512;
  sprite.height = 150;
  const c = sprite.getContext("2d");
  c.translate(0, 75);
  const bend = rand() * 11 - 5;
  const path = (s, side) => {
    const w = Math.sin(s * Math.PI) ** 0.418 * (1 - s * s * 0.412);
    return [
      5 + s * 501,
      side * w * (side > 0 ? 68 : 59) + bend * Math.sin(s * Math.PI),
    ];
  };
  const grey = (n) => "rgb(" + n + "," + n + "," + n + ")";
  for (const side of [-1, 1]) {
    c.save();
    c.beginPath();
    for (let j = 0; j <= 96; j++) {
      const [x, y] = path(j / 96, side);
      c.lineTo(x, y + rand() * 0.83);
    }
    for (let j = 96; j >= 0; j--) {
      const [x, y] = path(j / 96, 0);
      c.lineTo(x, y - side);
    }
    c.closePath();
    const gradient = c.createLinearGradient(0, 0, 0, side * 63);
    gradient.addColorStop(0, grey(side === 1 ? 116 : 174));
    gradient.addColorStop(0.11, grey(side === 1 ? 132 : 165));
    gradient.addColorStop(0.49, grey(side === 1 ? 114 : 138));
    gradient.addColorStop(0.94, grey(side === 1 ? 56 : 62));
    c.fillStyle = gradient;
    c.fill();
    c.clip();
    if (barred)
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(117 + k * 105, 1);
        c.quadraticCurveTo(89 + k * 105, 42 * side, 37 + k * 105, 73 * side);
        c.strokeStyle = "rgba(0,0,0,.39)";
        c.lineWidth = 28 + rand() * 12;
        c.stroke();
      }
    for (let j = 0; j < 196; j++) {
      const s = j / 196;
      const [x, y] = path(s, side);
      const [a, b] = path(
        Math.min(1, s + 0.207 * Math.sin(Math.PI * s) ** 0.7),
        0,
      );
      c.beginPath();
      c.moveTo(a, b);
      c.quadraticCurveTo(a - (a - x) * 0.363, b + (y - b) * 0.796, x, y);
      c.strokeStyle =
        rand() > 0.51 ? "rgba(255,255,255,.21)" : "rgba(0,0,0,.25)";
      c.lineWidth = 0.55 + rand() * 2.13;
      c.stroke();
      if (rand() > 0.954) {
        c.beginPath();
        c.moveTo(a + (x - a) * 0.31, b + (y - b) * 0.54);
        c.lineTo(x - 3, y);
        c.lineTo(x + 2, y);
        c.fillStyle = "rgba(0,0,0,.56)";
        c.fill();
      }
    }
    c.restore();
  }
  c.beginPath();
  c.moveTo(15, 0);
  c.quadraticCurveTo(243, bend * 1.847, 487, 0);
  c.lineWidth = 3.7;
  c.strokeStyle = "rgba(26,26,26,.76)";
  c.stroke();
  c.lineWidth = 1.79;
  c.strokeStyle = "rgba(255,255,255,.57)";
  c.stroke();
  c.beginPath();
  for (let j = 0; j <= 96; j++) {
    const [x, y] = path(j / 96, -1);
    c.lineTo(x, y);
  }
  for (let j = 96; j >= 0; j--) {
    const [x, y] = path(j / 96, 1);
    c.lineTo(x, y);
  }
  c.closePath();
  c.lineWidth = 4.2;
  c.strokeStyle = "rgba(42,42,42,.61)";
  c.stroke();
  return sprite;
}
function makeWing(id) {
  const rand = randomStream(identity(id));
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  const barred = ["bird", "owl", "jay", "pigeon", "hen"].includes(id);
  const tiles = Array.from({ length: 5 }, () => featherTile(rand, barred));
  const tip =
    "bird" === id || "eagle" === id || "magpie" === id || "kingfisher" === id;
  const layers = [
    [7, 0.057, 0.726, 0.235, 0.061],
    [7, 0.226, 0.584, 0.232, 0.111],
    [8, 0.381, 0.443, 0.205, 0.157],
    [9, 0.536, 0.381, 0.185, 0.165],
    [9, 0.681, 0.275, 0.164, 0.147],
    [8, 0.789, 0.228, 0.151, 0.114],
  ];
  for (let k = 0; k < layers.length; k++) {
    const [count, start, len, width, spread] = layers[k];
    for (let j = 0; j < count; j++) {
      const v = j / (count - 1) - 0.5;
      const a =
        start + v * v * spread * 3.362 - v * 0.039 + (rand() - 0.5) * 0.045;
      const b =
        0.5 + v * (0.589 + 0.262 * Math.sin(k * 0.645)) + 0.013 * rand();
      const angle =
        -v * (0.34 + 0.613 * Math.abs(v)) +
        0.053 * (rand() - 0.5) +
        0.07 * Math.sin(k);
      c.save();
      c.translate(a * 1024, b * 512);
      c.rotate(angle);
      c.globalAlpha = 0.847 + 0.153 * rand();
      c.drawImage(
        tiles[Math.floor(rand() * tiles.length)],
        0,
        -width * 256,
        len * 1024,
        width * 512,
      );
      c.restore();
    }
  }
  // Blend the feather roots into the breast instead of drawing a hard edge.
  const fade = c.createLinearGradient(0, 0, 1024, 0);
  fade.addColorStop(0, "transparent");
  fade.addColorStop(0.16, "#fff");
  fade.addColorStop(tip ? 0.689 : 0.588, "#fff");
  fade.addColorStop(1, "transparent");
  c.globalCompositeOperation = "destination-in";
  c.fillStyle = fade;
  c.fillRect(0, 0, 1024, 512);
  const map = new T.CanvasTexture(canvas);
  map.flipY = false;
  map.anisotropy = 4;
  return map;
}

// Wing patterning uses the lateral projection and a mask at the breastbone.
// Head accents, feet and bill retain the original painted UV details.
function flightFeathers(id) {
  const hover = id === "hummer";
  return `
   float a=abs(x);
   float span=max(.0,a-.134);
   float flight=smoothstep(.134,.258,a)*smoothstep(-.133,.008,y);
   float chord=dot(vec2(z,y-.175-span*${hover ? ".470" : ".793"}),vec2(.744,.668));
   float bundle=(chord+.15)*15.9/(span+.432)+.31*sin(3.*a);
   float r=fract(bundle)-.5;
   float shaft=1.-smoothstep(.013,.054,abs(r));
   float rim=smoothstep(.387,.494,abs(r));
   float barb=sin(span*395.+abs(r)*10.);
   float bar=.861+.139*cos(17.*bundle)+.081*barb+.043*grain+.193*shaft-.351*rim;
   ${
     hover
       ? `
     float green=smoothstep(.013,.142,c.g-.414*c.r-.209*c.b);
     float back=smoothstep(-.019,.183,y-1.304*z);
     float tail=1.-smoothstep(-.416,-.231,z);
     float ruby=smoothstep(.014,.104,c.r-.733*c.g-.131*c.b);
     float breast=(1.-back)*(1.-tail)*green*(1.-smoothstep(.096,.204,y));
     vec3 copper=mix(vec3(.011,.106,.064),vec3(.147,.257,.027),.411+.247*contour+.156*grain);
     vec3 emerald=mix(copper,c*vec3(.324,.526,.382),.314);
     c=mix(c,emerald,green*back*.962);
     c=mix(c,vec3(.489,.484,.369)*(.912+.116*grain+.158*contour),breast*.838);
     c=mix(c,c*vec3(1.136,.737,.69),ruby);
     c=mix(c,vec3(.008,.045,.033)*(.881+.217*contour+.334*vane),tail*.919);
     vec3 blade=vec3(.082,.083,.086)*(.612+.376*c.g);
     blade=mix(vec3(.014,.079,.046),blade,smoothstep(.226,.411,a));
     c=mix(c,blade*bar,flight);
   `
       : `
     float edge=smoothstep(.161,.417,span);
     vec3 blade=mix(c*vec3(.411,.674,.813),vec3(.031,.039,.061),.491*edge+.211);
     c=mix(c,blade*bar,flight);
     float streamers=(1.-smoothstep(-.214,-.121,z))*(1.-smoothstep(-.22,-.13,y));
     float dash=(1.-smoothstep(.013,.031,abs(y+.358-.214*cos(x*9.))))*smoothstep(.07,.114,a);
     c=mix(c,vec3(.742,.728,.66),streamers*dash*.683);
   `
   }
 `;
}
export function plumage(id, spec) {
  const region = fields[id];
  const map = region ? makeWing(id) : undefined;
  const wing = region ? wingCode(region, id) : "";
  const cap = format(spec.beak),
    floor = format(spec.floor);
  const gloss = [
    "hummer",
    "pigeon",
    "duck",
    "crow",
    "magpie",
    "kingfisher",
    "peacock",
  ].includes(id);
  const stain =
    id === "owl"
      ? `
   float back=(1.-smoothstep(.049,.337,z));
   float bands=smoothstep(.416,.917,cos(tips+3.*cos(19.*x+7.*z)+grain));
   c=mix(c,c*vec3(.592,.601,.681)*(1.17-.52*bands),back*.977);
   float block=(1.-smoothstep(-.471,-.342,y))*smoothstep(-.117,.067,z);
   c=mix(c,vec3(.151,.073,.028)*(.814+.122*sin(138.*y+3.*sin(x*14.))+.142*grain),block);
 `
      : id === "bird"
        ? `
   c*=vec3(1.,.945,.862)*(1.-.091*smoothstep(.11,.34,x));
 `
        : id === "parrot"
          ? `
   float bark=(1.-smoothstep(-.46,-.349,y))*smoothstep(-.243,-.064,z);
   c=mix(c,vec3(.209,.112,.053)*(.737+.143*sin(y*183.+3.*sin(x*17.)+grain)+.145*grain),bark);
 `
          : id === "bat"
            ? `
   float skin=smoothstep(.088,.171,abs(x));
   float folds=cos(137.*z+11.*sin(5.*abs(x))+8.*sin(8.*y));
   float capillary=sin(79.*z+91.*y+3.*sin(11.*abs(x)))+.349*grain;
   float warm=smoothstep(.751,1.173,capillary);
   vec3 leather=c*vec3(.611,.459,.386)*(.874+.061*folds+.047*grain);
   c=mix(c,mix(leather,leather*vec3(.962,.643,.512),warm*.667),skin);
 `
            : id === "swallow" || id === "hummer"
              ? flightFeathers(id)
              : "";
  const tail = [
    "bird",
    "robin",
    "eagle",
    "pigeon",
    "crow",
    "vulture",
    "jay",
    "magpie",
    "seagull",
    "kingfisher",
  ].includes(id)
    ? `
   float rectrix=1.-smoothstep(${format(fields[id]?.[0] ?? -0.46)}-.137,${format(fields[id]?.[0] ?? -0.46)}+.045,z);
   float fan=atan(x,.156-z)*19.65+.045*grain;
   float ray=fract(fan)-.5;
   float midrib=1.-smoothstep(.006,.049,abs(ray));
   float border=smoothstep(.37,.507,abs(ray));
   float gaps=.838+.142*midrib-.316*border+.078*sin(441.*z-8.*abs(ray));
   c=mix(c,c*gaps,rectrix);
 `
    : "";
  const glsl = `
 ${map ? "uniform sampler2D wingMap;" : ""}
 vec3 pigmentAt(vec3 c,vec3 p){
   float x=p.x,y=p.y,z=p.z;
   float comb=1.43*y+.73*z;
   float grain=.53*sin(463.*x+17.*sin(12.*z)+12.*y)+.35*sin(372.*comb+13.*sin(21.*x));
   float chin=smoothstep(${floor},${floor}+.071,y)*(1.-smoothstep(${cap}-.157,${cap},z));
   float angle=atan(x,z+.075);
   float tips=66.*y+4.*sin(12.*z+5.*y)+2.*cos(angle*19.+sin(13.*y));
   float contour=cos(tips+grain*.224);
   float vane=sin(313.*x-.413*tips+29.*z+sin(54.*y));
   c*=1.+chin*(grain*.121+vane*.078+contour*.059);
   ${stain}
   ${tail}
   ${wing}
   return c;
 }
 `;
  function extra(shader) {
    if (map) shader.uniforms.wingMap = { value: map };
  }
  function apply(shader) {
    extra(shader);
    shader.vertexShader =
      "varying vec3 restWild;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrestWild=position;",
      );
    shader.fragmentShader =
      glsl +
      "\nvarying vec3 restWild;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n diffuseColor.rgb=pigmentAt(diffuseColor.rgb,restWild);",
      );
    if (id === "bat")
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     float thin=smoothstep(.087,.183,abs(restWild.x));
     float pale=1.-smoothstep(.07,.27,length(outgoingLight));
     outgoingLight+=pale*mix(diffuseColor.rgb*.253,vec3(.053,.028,.017),thin);
     #include <opaque_fragment>
   `,
      );
    if (id === "hummer" || id === "swallow")
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     float pinion=smoothstep(.134,.277,abs(restWild.x));
     float dark=1.-smoothstep(.007,.188,length(outgoingLight));
     outgoingLight+=dark*(diffuseColor.rgb*(.138+.213*pinion)+vec3(.007,.009,.012)*pinion);
     #include <opaque_fragment>
   `,
      );
    if (gloss)
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     float sheen=pow(max(0.,1.-abs(normal.z)),1.54);
     float saturation=clamp(7.7*(diffuseColor.g+diffuseColor.b-1.6*diffuseColor.r),0.,1.);
     outgoingLight+=saturation*sheen*vec3(.008,.047,.061)*(.68+.32*normal.y);
     #include <opaque_fragment>
   `,
      );
  }
  function own(material) {
    if (map) material.addEventListener("dispose", () => map.dispose());
  }
  return { glsl, extra, apply, own };
}
function wingCode([a, b, c, d, w], id) {
  const L = Math.hypot(c - a, d - b);
  const scale = id === "owl" ? 1.44 : id === "bird" ? 1.68 : 1.55;
  return `
   vec2 axis=vec2(${format((c - a) / L)},${format((d - b) / L)});
   vec2 q=vec2(z,y)-vec2(${format(a)},${format(b)});
   vec2 field=vec2(dot(q,axis)/${format(L)},dot(q,vec2(-axis.y,axis.x))/${format(2 * w)}+.5);
   vec4 layer=texture2D(wingMap,field);
   float cover=smoothstep(.039,.162,abs(x))*smoothstep(.002,.167,field.y)*(1.-smoothstep(.824,1.,field.y));
   float feather=1.+${format(scale)}*(layer.r-.505)*1.59;
   float darkness=1.-smoothstep(.056,.179,c.g);
   vec3 tint=(c+vec3(.0037,.0042,.005)*darkness)*max(.222,feather);
   c=mix(c,tint,layer.a*cover*.852);
 `;
}
