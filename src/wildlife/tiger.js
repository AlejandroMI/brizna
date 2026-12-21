import * as T from "three";
import { randomStream } from "./motion";

// The forehead and malar markings are painted on an unfolded half-mask.
// Its horizontal axis follows the muzzle, then rolls over the cheekbone.
// Vertical distance extends over the crown. Each side picks up different
// perturbations as the same texture is sampled on the hide and on the coat.
export function portrait(ink) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1024;
  const c = canvas.getContext("2d");
  c.scale(canvas.width / 480, canvas.height / 768);
  c.fillStyle = "#be702f";
  c.fillRect(0, 0, 480, 768);
  const black = "#1e1914",
    sepia = "#422515",
    white = "#ffefda";
  function glaze(x, y, a, b, color, angle = 0, inner = 0.15) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(a, b);
    const v = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    v.addColorStop(0, color);
    v.addColorStop(inner, color);
    v.addColorStop(1, color + "00");
    c.fillStyle = v;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  const stroke = (color, w, points, a = 0.04, b = 0.07) => {
    c.fillStyle = color;
    ink(c, points, w * (w > 8 ? 1.31 : 1.19), a, b, 0.197);
  };
  // Warm occiput and mane fading to a pale throat.
  glaze(182, 461, 266, 239, "#dc8c38");
  glaze(0, 405, 84, 219, "#965123");
  glaze(255, 253, 289, 158, "#f3d9b2", 0, 0.66);
  glaze(377, 351, 113, 139, "#ffe9c9", -0.28, 0.42);
  glaze(158, 262, 200, 86, white, -0.22, 0.55);
  glaze(35, 183, 181, 94, white, 0, 0.39);
  glaze(199, 463, 131, 129, "#d98832");
  glaze(18, 571, 127, 99, "#eeaa5e");
  glaze(9, 448, 43, 143, "#c57632");
  glaze(8, 363, 52, 61, "#bc773b");
  // Chin, lip line, whisker pads.
  glaze(98, 248, 112, 26, "#281911", -0.11, 0.63);
  glaze(138, 265, 80, 40, black, 0.22, 0.46);
  glaze(130, 318, 80, 62, "#ebb367");
  glaze(12, 284, 103, 30, "#f9e8ca", 0, 0.62);
  glaze(69, 293, 49, 39, white, 0.16, 0.51);
  glaze(105, 286, 29, 30, "#e6ba82", -0.7, 0.51);
  glaze(50, 311, 21, 24, white, -0.25, 0.49);
  // Eyes and superciliary arches.
  glaze(138, 532, 83, 60, white, -0.24, 0.32);
  glaze(82, 514, 50, 59, white, -0.17, 0.54);
  glaze(106, 504, 39, 24, white, -0.44, 0.52);
  glaze(91, 456, 62, 38, "#4c2613", 0.28, 0.44);
  glaze(83, 448, 48, 31, "#180f0d", 0.25, 0.72);
  glaze(91, 433, 44, 13, white, 0.36, 0.67);
  glaze(52, 458, 22, 32, "#633314", -0.23);
  glaze(57, 445, 16, 30, "#191311", -0.36, 0.52);
  glaze(67, 432, 9, 16, white, -0.27, 0.49);
  glaze(121, 464, 35, 17, "#171211", 0.53, 0.61);
  // Uneven forks at the crown rather than a regular wave.
  stroke(black, 18, [
    [2, 618],
    [37, 621],
    [86, 601],
    [128, 581],
    [153, 561],
  ]);
  stroke(
    black,
    8,
    [
      [0, 643],
      [41, 642],
      [86, 626],
      [123, 619],
      [176, 589],
      [231, 557],
    ],
    0.9,
  );
  stroke(
    black,
    11,
    [
      [-1, 674],
      [47, 681],
      [132, 652],
      [181, 620],
      [219, 610],
    ],
    0.83,
  );
  stroke(black, 9, [
    [27, 690],
    [65, 664],
    [83, 661],
    [107, 645],
  ]);
  stroke(
    black,
    15,
    [
      [5, 731],
      [49, 715],
      [125, 691],
      [181, 677],
      [232, 633],
    ],
    0.77,
  );
  stroke(sepia, 5, [
    [1, 614],
    [4, 594],
    [0, 559],
    [3, 539],
    [0, 510],
  ]);
  stroke(
    black,
    13,
    [
      [-1, 610],
      [31, 593],
      [65, 584],
      [87, 570],
      [131, 560],
    ],
    0.91,
  );
  stroke(black, 8, [
    [27, 593],
    [55, 601],
    [82, 582],
    [94, 567],
  ]);
  stroke(
    black,
    9,
    [
      [0, 578],
      [42, 564],
      [58, 551],
      [76, 541],
    ],
    0.79,
  );
  stroke(black, 5, [
    [13, 553],
    [30, 543],
    [39, 516],
    [45, 501],
  ]);
  stroke(black, 12, [
    [67, 566],
    [94, 560],
    [120, 543],
    [143, 541],
    [176, 513],
  ]);
  stroke(black, 8, [
    [89, 559],
    [87, 534],
    [110, 511],
    [128, 502],
  ]);
  stroke(black, 9, [
    [152, 561],
    [186, 539],
    [191, 506],
    [232, 483],
  ]);
  // The broken dark rim continues beyond both corners of the eyelid.
  stroke(black, 8, [
    [67, 418],
    [53, 435],
    [61, 454],
    [85, 466],
    [109, 465],
    [147, 486],
    [154, 509],
  ]);
  stroke(black, 6, [
    [48, 432],
    [60, 464],
    [67, 476],
    [68, 502],
  ]);
  stroke(black, 9, [
    [94, 474],
    [114, 484],
    [126, 499],
    [157, 516],
  ]);
  stroke(black, 6, [
    [63, 442],
    [82, 439],
    [111, 449],
    [134, 464],
  ]);
  stroke(black, 3.8, [
    [57, 433],
    [61, 410],
    [72, 381],
    [81, 361],
  ]);
  stroke(sepia, 4, [
    [133, 445],
    [122, 432],
    [105, 427],
    [83, 417],
  ]);
  stroke(black, 7, [
    [132, 423],
    [153, 416],
    [161, 433],
    [161, 459],
  ]);
  // Paired cheek slashes run over the malar arch to the jaw.
  stroke(black, 16, [
    [189, 507],
    [174, 480],
    [183, 461],
    [199, 436],
    [210, 408],
    [204, 388],
    [213, 347],
    [196, 323],
    [169, 306],
    [142, 280],
  ]);
  stroke(black, 11, [
    [200, 334],
    [175, 347],
    [162, 366],
    [136, 373],
  ]);
  stroke(black, 9, [
    [200, 347],
    [181, 361],
    [178, 389],
    [163, 402],
  ]);
  stroke(black, 6, [
    [167, 347],
    [137, 355],
    [120, 341],
    [103, 325],
  ]);
  stroke(black, 18, [
    [259, 559],
    [268, 520],
    [249, 478],
    [259, 464],
    [270, 426],
    [261, 399],
    [277, 368],
    [262, 336],
    [228, 309],
    [191, 278],
    [172, 256],
  ]);
  stroke(black, 12, [
    [257, 393],
    [250, 372],
    [234, 357],
    [209, 356],
  ]);
  stroke(black, 13, [
    [202, 280],
    [221, 290],
    [265, 282],
    [295, 293],
    [326, 323],
    [341, 363],
  ]);
  stroke(black, 18, [
    [323, 536],
    [323, 484],
    [346, 444],
    [349, 407],
    [368, 380],
    [354, 317],
    [334, 284],
    [305, 266],
  ]);
  stroke(black, 13, [
    [403, 501],
    [395, 475],
    [418, 422],
    [408, 394],
    [435, 360],
    [433, 298],
  ]);
  stroke(sepia, 6, [
    [292, 321],
    [298, 347],
    [284, 363],
  ]);
  // Whisker follicles are not evenly spaced or identical in size.
  const rand = randomStream(58921);
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 7; j++) {
      const x = 23 + j * 10 + rand() * 4 + row * 3;
      const y = 275 + row * 11 + 0.0043 * (x - 39) ** 2 + rand() * 4;
      if (row === 2 && x < 55) continue;
      glaze(
        x,
        y,
        4.7 + rand() * 2.2,
        2.4 + rand() * 2,
        sepia,
        (x - 24) * 0.008,
        0.38,
      );
    }
  for (let j = 0; j < 33; j++) {
    const t = rand(),
      x = 94 + rand() * 63;
    glaze(
      x,
      327 + 68 * t,
      2 + rand() * 5,
      2 + rand() * 3,
      j % 2 ? sepia : black,
      -0.68,
      0.37,
    );
  }
  for (let j = 0; j < 29; j++) {
    const x = 6 + rand() * 43;
    glaze(
      x,
      483 + rand() * 71,
      1 + rand() * 2,
      1.3 + rand() * 4,
      sepia,
      -0.47,
      0.31,
    );
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}

export const maskShader = `
 uniform sampler2D faceMark;
 vec3 tigerHead(vec3 body,vec3 source,vec3 p){
   float x=abs(p.x),y=p.y,z=p.z;
   float fade=smoothstep(.538,.666,z)*smoothstep(.078,.223,y);
   if(fade==0.)return body;
   float jitter=.0016*sin(72.*p.x+92.*y+69.*z)+.00137*sin(156.*p.x-37.*y+99.*z);
   float u=x+max(0.,.856-z)*.91*smoothstep(.081,.167,x)+max(0.,.68-z)*.49;
   float v=y+.67*smoothstep(.50,.57,y)*max(.798-z,0.);
   vec2 lookup=(vec2(u,v)+jitter*vec2(.73,.88))/vec2(.48,.768);
   vec3 color=texture2D(faceMark,lookup).rgb;
   float grain=.53*sin(625.*y+318.*p.x+166.*z)+.47*sin(519.*z+438.*p.x-148.*y);
   color*=.84+.129*grain+.073*sin(21.*z+15.*p.x+6.*y);
   // Leave the relief of the rhinarium and lips in the original UV space.
   float nose=1.-smoothstep(.042,.062,x+.42*max(0.,.29-y)+.26*max(0.,y-.325));
   nose*=1.-smoothstep(.328,.341,y+2.2*x*x);
   nose*=smoothstep(.282,.299,y)+.98*(1.-smoothstep(.004,.012,x))*(1.-smoothstep(.286,.301,y));
   float lips=1.-smoothstep(.258,.274,y);
   float keep=max(lips,nose)*smoothstep(.875,.945,z);
   color=mix(color,source*vec3(.511,.413,.321),keep);
   // Reverse of each pinna has a dark field and a white ocellus.
   float ear=smoothstep(.113,.17,x)*smoothstep(.499,.562,y)*(1.-smoothstep(.693,.757,z));
   float back=(1.-smoothstep(.575,.604,z+.23*(x-.173)));
   float ocellus=1.-smoothstep(.69,1.,length((vec2(x,y)-vec2(.181,.625))/vec2(.042,.026)));
   vec3 behind=mix(vec3(.012,.009,.007),vec3(.858,.795,.649),ocellus);
   color=mix(color,mix(source*.62,behind,back),ear);
   return mix(body,color,max(fade,ear));
 }
`;
