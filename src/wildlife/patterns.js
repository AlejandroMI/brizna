import { portrait, maskShader } from "./tiger";
import * as T from "three";
import { randomStream, identity } from "./motion";

// An anatomical ink layer in the animal's rest coordinates, independent of the
// source UV islands. Render it once, then share it between the skin and hairs.
function canvasMask(id, draw, periodic = false) {
  const size = 1024,
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  c.fillStyle = "#000";
  c.fillRect(0, 0, size, size);
  c.fillStyle = c.strokeStyle = "#fff";
  if (!periodic) {
    c.translate(size / 2, size / 2);
    c.scale(size / 2.5, size / 2.5);
  }
  draw(c, randomStream(identity(id)));
  const tex = new T.CanvasTexture(canvas);
  tex.flipY = false;
  if (periodic) tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// Tapered bands with off-axis forks following the flank, hock and rump.
function ink(c, points, width, start = 0.05, end = 0.06, roughness = 0.1) {
  const curve = new T.CatmullRomCurve3(
    points.map(([x, y]) => new T.Vector3(x, y, 0)),
  );
  const n = 48;
  c.beginPath();
  for (const sign of [-1, 1])
    for (let i = 0; i <= n; i++) {
      const t = sign < 0 ? i / n : 1 - i / n;
      const p = curve.getPoint(t),
        d = curve.getTangent(t);
      const v = Math.min(
        1,
        start + (1 - start) * t * 5.7,
        end + (1 - end) * (1 - t) * 5.7,
      );
      const w =
        width *
        0.5 *
        sign *
        v *
        (1 +
          roughness * Math.sin(13 * t + points[0][0] * 41) +
          0.034 * Math.cos(88 * t));
      c.lineTo(p.x + w * d.y, p.y - w * d.x);
    }
  c.closePath();
  c.fill();
}
function tiger(c, random) {
  const bands = [
    [-0.617, -0.552, -0.488, -0.513, -0.136, 0.051],
    [-0.55, -0.482, -0.419, -0.45, -0.21, 0.025],
    [-0.467, -0.412, -0.343, -0.398, -0.159, 0.039],
    [-0.37, -0.315, -0.272, -0.31, -0.192, 0.037],
    [-0.28, -0.234, -0.201, -0.264, -0.118, 0.024],
    [-0.209, -0.168, -0.101, -0.157, -0.102, 0.044],
    [-0.109, -0.081, -0.021, -0.077, -0.186, 0.026],
    [-0.028, 0.002, 0.059, 0.038, -0.051, 0.045],
    [0.049, 0.097, 0.142, 0.094, -0.126, 0.028],
    [0.118, 0.149, 0.201, 0.174, -0.218, 0.031],
    [0.19, 0.249, 0.294, 0.259, -0.088, 0.041],
    [0.267, 0.348, 0.398, 0.333, -0.16, 0.031],
    [0.371, 0.416, 0.492, 0.403, -0.141, 0.038],
    [0.453, 0.503, 0.567, 0.526, 0.024, 0.044],
    [0.536, 0.596, 0.636, 0.594, 0.143, 0.031],
  ];
  for (const [a, b, d, e, h, w] of bands) {
    const start = 0.572 + 0.055 * random();
    ink(
      c,
      [
        [a, start],
        [b, 0.347],
        [d, 0.152],
        [e, h],
      ],
      w,
      0.88,
      0.015,
      0.265,
    );
    if (random() > 0.24) {
      const u = random() > 0.5 ? 1 : -1;
      ink(
        c,
        [
          [b, 0.33],
          [b + 0.038 * u, 0.263],
          [d + 0.038 * u, 0.165],
          [e + 0.053 * u, h + 0.03],
        ],
        w * 0.51,
        0.32,
        0.034,
        0.22,
      );
    }
  }
  for (const s of [-1, 1]) {
    const z = s === 1 ? 0.342 : -0.452;
    for (let j = 0; j < 4; j++) {
      const y = -0.369 + j * 0.078;
      ink(
        c,
        [
          [z - 0.198, y + 0.038],
          [z - 0.024, y + 0.017],
          [z + 0.067, y - 0.029],
          [z + 0.169, y - 0.006],
        ],
        0.023 + (j % 2) * 0.009,
        0.11,
        0.08,
        0.28,
      );
    }
  }
}
function zebra(c) {
  // More nearly vertical in front, sweeping outward into broad horizontal bands.
  const paths = [
    [
      [0.535, 0.1],
      [0.398, 0.227],
      [0.314, 0.383],
      [0.197, 0.672],
    ],
    [
      [0.526, 0.021],
      [0.389, 0.148],
      [0.288, 0.314],
      [0.132, 0.621],
    ],
    [
      [0.453, -0.078],
      [0.351, 0.057],
      [0.247, 0.233],
      [0.076, 0.65],
    ],
    [
      [0.412, -0.23],
      [0.325, -0.026],
      [0.185, 0.198],
      [0.013, 0.65],
    ],
    [
      [0.31, -0.241],
      [0.25, -0.094],
      [0.123, 0.175],
      [-0.068, 0.6],
    ],
    [
      [0.221, -0.29],
      [0.179, -0.082],
      [0.065, 0.127],
      [-0.143, 0.584],
    ],
    [
      [0.115, -0.321],
      [0.068, -0.074],
      [-0.039, 0.176],
      [-0.206, 0.53],
    ],
    [
      [0.005, -0.337],
      [-0.058, -0.064],
      [-0.126, 0.173],
      [-0.278, 0.57],
    ],
    [
      [-0.099, -0.335],
      [-0.174, -0.065],
      [-0.225, 0.17],
      [-0.344, 0.564],
    ],
    [
      [-0.203, -0.302],
      [-0.286, -0.064],
      [-0.295, 0.193],
      [-0.429, 0.543],
    ],
    [
      [-0.307, -0.362],
      [-0.384, -0.019],
      [-0.376, 0.223],
      [-0.516, 0.431],
    ],
    [
      [-0.425, -0.359],
      [-0.486, -0.046],
      [-0.456, 0.202],
      [-0.579, 0.315],
      [-0.778, 0.38],
    ],
    [
      [-0.56, -0.356],
      [-0.571, -0.028],
      [-0.538, 0.132],
      [-0.651, 0.208],
      [-0.907, 0.261],
    ],
    [
      [-0.682, -0.308],
      [-0.664, -0.017],
      [-0.642, 0.068],
      [-0.887, 0.138],
    ],
    [
      [-0.761, -0.247],
      [-0.754, -0.077],
      [-0.738, -0.017],
      [-0.916, 0.021],
    ],
  ];
  for (let i = 0; i < paths.length; i++)
    ink(c, paths[i], 0.047 + 0.0017 * i, 0.49, 0.935, 0.08);
  for (const z of [0.29, -0.591]) {
    for (let j = 0; j < 7; j++) {
      const y = -0.676 + j * 0.071;
      ink(
        c,
        [
          [z - 0.231, y + 0.028],
          [z - 0.063, y + 0.019],
          [z + 0.086, y - 0.006],
          [z + 0.221, y - 0.013],
        ],
        0.034 + 0.0021 * j,
        0.84,
        0.83,
        0.082,
      );
    }
  }
}

function spotted(c, random, id) {
  // A periodic Poisson-like scatter avoids a seam on the back's longitude.
  const rows = id === "cheetah" ? 25 : id === "lynx" ? 22 : 21,
    cell = 1024 / rows;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < rows; i++) {
      if (id === "lynx" && random() < 0.2) continue;
      const x = (i + 0.5 + (random() - 0.5) * 0.51) * cell,
        y = (j + 0.5 + (random() - 0.5) * 0.49) * cell;
      const r =
        cell * (0.235 + 0.115 * random()) * (id === "lynx" ? 0.87 : 1.16);
      const phase = random() * Math.PI * 2;
      const parts = [];
      if (id === "leopard") {
        let a = 0;
        while (a < 5.91) {
          const length = 0.133 + random() * 0.814;
          parts.push([a, Math.min(6.11, a + length), 0.558 + 0.412 * random()]);
          a += length + 0.427 + random() * 0.753;
        }
      }
      for (let dx of [-1024, 0, 1024])
        for (let dy of [-1024, 0, 1024]) {
          if (
            x + dx < -cell ||
            x + dx > 1024 + cell ||
            y + dy < -cell ||
            y + dy > 1024 + cell
          )
            continue;
          c.save();
          c.translate(x + dx, y + dy);
          c.rotate(phase);
          c.scale(r, r * (0.83 + 0.28 * Math.sin(phase * 11)));
          if (id === "leopard") {
            c.fillStyle = "#353535";
            c.beginPath();
            c.arc(0, 0, 1.04, 0, Math.PI * 2);
            c.fill();
            c.lineCap = "round";
            for (let [a, b, w] of parts) {
              c.beginPath();
              for (let l = 0; l <= 10; l++) {
                const angle = a + (l * (b - a)) / 10,
                  radius = 0.841 + 0.129 * Math.cos(4 * angle + phase);
                c.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
              }
              c.lineWidth = w;
              c.stroke();
            }
          } else {
            c.fillStyle = "#fff";
            c.beginPath();
            for (let l = 0; l <= 18; l++) {
              const a = (l * Math.PI) / 9,
                len =
                  0.862 +
                  0.076 * Math.sin(3 * a + phase) +
                  0.064 * Math.sin(5 * a);
              c.lineTo(len * Math.cos(a), len * Math.sin(a));
            }
            c.fill();
          }
          c.restore();
        }
    }
}

const tigerCoat = `
 float lumbar=1.-smoothstep(.548,.667,z+.082*y);

 float belly=(1.-smoothstep(-.145,.019,y))*(1.-smoothstep(.17,.335,abs(z)));
 float throat=smoothstep(.416,.586,z)*(1.-smoothstep(.13,.239,y));
 float noise=.65*sin(17.*z+7.*y)+.35*sin(33.*y+15.*x+7.*z);
 vec2 plane=vec2(z+.018*noise+.022*x,y+.018*noise+.009*sin(18.*z));
 float band=texture2D(inkMap,plane*.4+.5).r;
 float tail=(1.-smoothstep(-.63,-.565,z))*smoothstep(-.215,.06,y)+(1.-smoothstep(-.776,-.677,z))*(1.-smoothstep(-.215,.06,y));
 float wrap=1.-smoothstep(-.573,-.41,z);
 float rear=sin(49.*(y-.218*z+noise*.031+abs(x)*.67)+.39*sin(13.*z+51.*x));
 band=max(band,(1.-smoothstep(.046,.134,y))*wrap*smoothstep(.33,.51,rear));
 float leg=1.-smoothstep(-.423,-.199,y);
 float front=smoothstep(-.27,.12,z);
 float sidePaw=smoothstep(.096,.196,abs(x));
 float taper=y-.053*front-.032*sin(38.*x+41.*z+2.*noise);
 band*=smoothstep(-.593,-.401,taper+sidePaw*.056);
 float bracelet=sin(73.*y+15.*x+20.*z+.94*sin(27.*z+16.*x)+.381*sin(41.*x));
 float bars=smoothstep(.648,.899,bracelet)*smoothstep(-.588,-.415,taper+.046*sidePaw);
 band=max(band,bars*sidePaw*leg*.798*(1.-tail));
 float forehead=smoothstep(.441,.557,y)*smoothstep(.554,.69,z)*(1.-smoothstep(.807,.856,z));
 band=max(band,forehead*smoothstep(.088,.556,cos(71.*(z+.3*abs(x)+sin(29.*x)*.011+.01*noise))));
 lumbar=max(lumbar,.836*forehead);
 band=mix(band,smoothstep(-.056,.26,sin(39.*(-z-y)+.81*sin(37.*x))),tail);
 band=max(band,1.-smoothstep(-1.081,-1.052,z));
 vec3 base=mix(vec3(.549,.159,.027),c,.44);
 base=mix(base,vec3(.864,.78,.62),.9*max(max(throat,belly),smoothstep(.56,.679,-y-.014*noise-.26*abs(x))*(1.-tail)));
 float sock=smoothstep(.336,.605,-y)*(1.-tail);
 float dapple=sin(157.*x+77.*z+27.*y)*sin(163.*y-101.*z+88.*x+sin(54.*x)*2.);
 vec3 lower=mix(vec3(.468,.164,.035),vec3(.817,.666,.431),.119+.476*smoothstep(.517,.625,-y+.027*noise)+.167*noise);
 lower*=1.-.145*smoothstep(.419,.854,dapple);
 float stance=sign(x)*smoothstep(.038,.588,-y);
 float foot=smoothstep(.558,.612,-y)*smoothstep(.405,.491,z-.089*stance+.891*(1.-front)+.157*stance*(1.-front));
 float toe=abs(x)-.155;
 float groove=min(abs(toe),abs(abs(toe)-.039));
 float split=1.-smoothstep(.001,.008,groove);
 lower=mix(lower,c,.21+.516*foot);
 lower*=1.-foot*split*(.54+.288*smoothstep(.598,.638,-y));
 base=mix(base,lower,sock);
 float value=.94+.085*noise;
 vec3 painted=mix(base,vec3(.019,.011,.006),band*.992);
 return tigerHead(mix(c,painted*value,lumbar),c,p);
`;
const zebraCoat = `
 float body=1.-smoothstep(.506,.604,z-.047*y);
 float wiggle=.007*sin(19.*z+8.*y+6.*x)+.0031*sin(25.*y-21.*z);
 vec2 plane=vec2(z+wiggle+.035*x,y+wiggle-.031*x);
 float stripe=texture2D(inkMap,plane*.4+.5).r;
 float mane=smoothstep(.193,.396,z+.06*y)*smoothstep(.192,.33,y);
 float neck=sin(76.*(y-.964*z+.1*x+wiggle+abs(x)*.27)+1.2*sin(12.*z+5.*y));
 stripe=mix(stripe,smoothstep(-.129,.032,neck),mane);
 float tail=(1.-smoothstep(-.792,-.721,z))*(1.-smoothstep(.066,.121,abs(x)));
 float hoof=1.-smoothstep(-.756,-.695,y);
 float ridge=smoothstep(.182,.355,y)*(1.-smoothstep(.009,.037,abs(x)));
 stripe=max(stripe,ridge);
 vec3 base=mix(vec3(.614,.61,.555),vec3(.017,.015,.013),stripe)*(.921+.19*c.r);
 float chest=smoothstep(.238,.507,z)*(1.-smoothstep(.018,.138,abs(x)))*(1.-smoothstep(.242,.431,y));
 return mix(c,base,body*(1.-max(max(tail,hoof),chest)));
`;
function spots(id) {
  const leopard = id === "leopard",
    lynx = id === "lynx";
  return `
 float dither=.0034*sin(44.*y+37.*x)+.0023*cos(z*46.+34.*x);
 float angle=atan(x+${leopard ? ".201" : "0."},y-${leopard ? ".254" : lynx ? ".039" : ".202"});
 vec2 around=vec2(z*.536+dither,.15915494*angle+.009*sin(15.*z)+.43*dither);
 float side=texture2D(inkMap,around).r;
 float underside=texture2D(inkMap,vec2(z*.56+x*.115,y*.49+x*.088)+dither).r;
 float bottom=1.-smoothstep(-.003,.094,y);
 float marks=mix(side,underside,bottom);
 ${
   leopard
     ? `
 float rump=(1.-smoothstep(-.899,-.733,z));
 vec2 seat=vec2(x*.574+y*.099,y*.512)+dither;
 marks=mix(marks,texture2D(inkMap,seat).r,rump);
 `
     : ""
 }
 float throat=smoothstep(.297,.574,z)*(1.-smoothstep(-.019,.187,y));
 float belly=1.-smoothstep(-.118,.083,y);
 float field=(1.-smoothstep(${leopard ? ".766,.914,z+.011*y" : lynx ? ".612,.782,z+.346*y" : ".45,.68,z+.04*y"}));
 field*=smoothstep(${leopard ? "-1.011,-.954" : lynx ? "-.792,-.651" : "-.659,-.468"},z);
 field*=smoothstep(${leopard ? "-.502,-.275" : lynx ? "-.713,-.51" : "-.687,-.519"},y);
 vec3 tawny=${leopard ? "vec3(.527,.247,.056)" : lynx ? "vec3(.355,.235,.134)" : "vec3(.647,.379,.095)"};
 vec3 pale=vec3(.76,.668,.50);
 vec3 base=mix(tawny,pale,.61*max(throat,belly*(1.-smoothstep(.14,.46,abs(z)))));
 vec3 painted=mix(base,vec3(.009,.006,.003),marks*${lynx ? ".777" : ".997"});
 ${
   leopard
     ? `
 float neck=smoothstep(.548,.812,z+.108*y);
 float headSide=abs(x+.109);
 vec3 scatter=sin(p*vec3(57.,53.,55.)+.89*sin(p.yzx*38.)+.53*cos(p.zxy*42.));
 float drops=1.-smoothstep(.698,.942,length(scatter));
 float lower=1.-smoothstep(-.276,.043,y);
 painted=mix(painted,mix(tawny,vec3(.012,.009,.006),drops),lower*.971);
 float inner=(1.-smoothstep(.09,.212,abs(x+.173)))*(1.-smoothstep(-.049,.119,y));
 painted=mix(painted,painted*vec3(1.33,1.996,3.54),inner*.614);
 vec3 collar=mix(c,vec3(.511,.239,.064),.384);
 collar=mix(collar,vec3(.813,.685,.49),.67*(1.-smoothstep(.231,.356,y)));
 collar=mix(collar,vec3(.011,.007,.003),drops*.964);
 painted=mix(painted,collar,neck*.974);
 float jaw=smoothstep(.867,1.077,z)*(1.-smoothstep(.264,.344,y));
 c=mix(c,c*vec3(1.29,1.057,.811),jaw*.791);
 float mask=smoothstep(.829,.957,z)*(1.-smoothstep(.976,1.129,z));
 c=mix(c,vec3(.016,.011,.007),mask*drops*smoothstep(.113,.192,headSide)*.782);
 c*=1.-.127*mask*(1.-smoothstep(.133,.292,headSide));
 float ear=smoothstep(.111,.162,headSide)*smoothstep(.537,.573,y)*(1.-smoothstep(.831,.858,z))*smoothstep(.736,.802,z);
 float pearl=1.-smoothstep(.331,1.,length((vec2(headSide,y)-vec2(.166,.567))/vec2(.038,.024)));
 painted=mix(painted,mix(vec3(.019,.013,.011),vec3(.769,.692,.519),pearl),ear);
 `
     : ""
 }
 ${
   lynx
     ? `
 float tail=1.-smoothstep(-.567,-.496,z);
 painted=mix(painted,vec3(.012,.009,.006),tail);
 c=mix(c,vec3(.011,.009,.007),tail+smoothstep(.751,.837,y));
 float beard=smoothstep(.057,.161,abs(x-.062))*(1.-smoothstep(.328,.533,y))*smoothstep(.518,.71,z);
 c=mix(c,c*vec3(1.047,.894,.817),.68*beard);
 `
     : leopard
       ? ""
       : `
 float throatNeck=smoothstep(.353,.501,z)*(1.-smoothstep(.667,.803,z))*smoothstep(.183,.381,y);
 vec3 fleck=sin(p*vec3(54.,46.,58.)+.693*sin(p.yzx*38.)+.361*cos(p.zxy*42.));
 float drops=1.-smoothstep(.699,.915,length(fleck));
 c=mix(c,vec3(.023,.016,.009),drops*throatNeck*.935);
 float crown=smoothstep(.658,.797,y)*(1.-smoothstep(.814,.929,z));
 c=mix(c,vec3(.029,.016,.008),drops*crown*.628);
 `
 }
 return mix(c,painted*(.92+.077*sin(16.*z+7.*y)+.06*cos(24.*x)),field);
 `;
}

const patches = {
  sloth: `
   // Branch axis follows the wood held between the claws.
   float u=max(0.,abs(x)-.19);
   float Y=y-.438-.56*pow(u,1.52);
   float Z=z-.197-.6*pow(u,1.71);
   float phi=atan(Y,Z);
   float radius=length(vec2(Y,Z));
   float arm=(1.-smoothstep(.053,.108,abs(abs(x)-.332)))*smoothstep(.529,.598,y);
   arm=max(arm,(1.-smoothstep(.085,.193,abs(abs(x)-.391)))*(1.-smoothstep(.341,.412,y)));
   float branch=max(1.-smoothstep(.178,.237,radius),smoothstep(.437,.516,abs(x))*smoothstep(.283,.399,y))*(1.-arm);
   branch*=1.-(1.-smoothstep(.081,.156,abs(abs(x)-.334)))*(1.-smoothstep(.037,.129,z));
   float ridges=sin(21.*phi+.96*sin(11.*x+7.*phi)+.742*sin(17.*x+3.*phi));
   float grain=.53*sin(69.*phi+7.*x+sin(11.*x-13.*phi))+.47*cos(92.*phi-14.*x+sin(173.*phi));
   float cracks=smoothstep(.727,.949,ridges+.21*grain);
   float moss=smoothstep(.199,.876,sin(x*13.+phi*3.)*cos(47.*y+33.*z+7.*x)+.18*grain);
   vec3 wood=mix(vec3(.076,.036,.014),vec3(.236,.119,.052),.57+.364*ridges+.214*grain);
   wood=mix(wood,vec3(.034,.016,.005),cracks*.754);
   wood=mix(wood,vec3(.142,.147,.044),moss*.731);
   return mix(c,wood,branch);
 `,
  horse: `
  float hair=cos(731.*y+sin(11.*z)*5.+36.*sin(x*6.)+66.*sin(4.*z));
  float strands=.968+.052*hair;
  return c*strands;
 `,
  pig: `
  float freckle=sin(92.*y+17.*z)+sin(125.*z+109.*x+sin(13.*y)*3.);
  return c*(.976+.074*smoothstep(.125,.775,freckle));
 `,
  sealion: `
  float flecks=.59*cos(383.*y+43.*x+sin(33.*z)*5.)+.36*sin(271.*x+24.*z+sin(19.*y)*7.);
  return c*vec3(.973,.923,.871)*(.939+.1*flecks);
 `,
  marmot: `
  float patchy=smoothstep(.03,.112,c.g-c.b)*smoothstep(.005,.129,y+.639);
  return mix(c,vec3(.201,.11,.056)*(.745+.66*c.r),patchy*.91);
 `,
  monkey: `
  float oxide=smoothstep(-.011,.005,c.g-.55*c.r)*smoothstep(-.014,.009,c.b-.41*c.r);
  vec3 umber=vec3(.132,.066,.028)*(.86+.235*sin(12.*y+9.*z));
  float keepFace=smoothstep(.305,.474,y)*smoothstep(.411,.631,z)*(1.-smoothstep(.707,.812,y));
  float protect=1.-smoothstep(.58,.71,y);
  return mix(c,umber,max(oxide,1.-protect)*(1.-keepFace)*(.982+.018*protect));
 `,
  gorilla: `
  float spotMask=smoothstep(.042,.169,c.r)*smoothstep(-.148,.225,y);
  float face=smoothstep(.269,.61,z)*smoothstep(.24,.51,y);
  return mix(c,vec3(.034,.033,.031),spotMask*(1.-face));
 `,
  wolf: `
  float stain=smoothstep(.003,.036,c.g-c.r)*smoothstep(.004,.04,c.b-c.r);
  return mix(c,vec3(dot(c,vec3(.29,.57,.14))),stain*.84);
 `,
  owl: `
  float back=1.-smoothstep(.14,.38,z);
  float grain=sin(104.*y+27.*z+sin(41.*x)*3.)*.28+sin(26.*x-26.*z+.5*sin(26.*y))*.38;
  return mix(c,c*vec3(.72,.74,.83)*(.807+.35*grain),back*.92);
 `,
};
export function pigment(id) {
  let face,
    mask,
    body = patches[id];
  if (id === "tiger") {
    mask = canvasMask(id, tiger);
    body = tigerCoat;
    face = portrait(ink);
  }
  if (id === "zebra") {
    mask = canvasMask(id, zebra);
    body = zebraCoat;
  }
  if (["leopard", "cheetah", "lynx"].includes(id)) {
    mask = canvasMask(id, (c, r) => spotted(c, r, id), true);
    body = spots(id);
  }
  const glsl = body
    ? `
 ${mask ? "uniform sampler2D inkMap;" : ""}
 ${face ? maskShader : ""}
 vec3 pigmentAt(vec3 c,vec3 p){
 float x=p.x,y=p.y,z=p.z;
 ${body}
 }
 `
    : "vec3 pigmentAt(vec3 c,vec3 p){return c;}";
  function extra(shader) {
    if (face) shader.uniforms.faceMark = { value: face };
    if (mask) shader.uniforms.inkMap = { value: mask };
  }
  function apply(shader) {
    if (!body) return;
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
  }
  function own(material) {
    if (mask)
      material.addEventListener("dispose", () => {
        mask.dispose();
        face?.dispose();
      });
  }
  return { glsl, extra, apply, own };
}
