import * as T from "three";
import { ease, randomStream } from "./motion";

// Repeating cellular relief. A one-channel tile of distances between the
// nearest two centres keeps the neighbour search out of the fragment pass.
function cracks() {
  const n = 384,
    period = 18,
    rand = randomStream(918);
  const jitter = Array.from(
    { length: period * period * 2 },
    () => 0.091 + 0.818 * rand(),
  );
  const tile = new Uint8Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const X = (x * period) / n,
        Y = (y * period) / n;
      const cellX = Math.floor(X),
        cellY = Math.floor(Y);
      let first = 8,
        second = 8;
      for (let j = cellY - 1; j <= cellY + 1; j++)
        for (let i = cellX - 1; i <= cellX + 1; i++) {
          const k =
            2 * (((i + period) % period) + period * ((j + period) % period));
          const dx = X - i - jitter[k],
            dy = Y - j - jitter[k + 1];
          const d = dx * dx + dy * dy;
          if (d < first) {
            second = first;
            first = d;
          } else if (d < second) second = d;
        }
      const edge = Math.sqrt(second) - Math.sqrt(first);
      tile[y * n + x] =
        255 *
        (0.72 * ease(0.007, 0.16, edge) +
          0.226 * ease(0.07, 0.53, edge) +
          0.049 * rand());
    }
  const texture = new T.DataTexture(tile, n, n, T.RedFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipMapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const surface = `
uniform sampler2D hideCracks;
varying vec3 restHide,hideDirection;
float hidePattern(vec3 p, vec3 w){
 return dot(w,vec3(texture2D(hideCracks,p.zy).r,texture2D(hideCracks,p.xz).r,texture2D(hideCracks,p.xy).r));
}
vec3 wrinkledNormal(vec3 surf,vec3 n,float height){
 vec3 dx=dFdx(surf),dy=dFdy(surf);
 vec3 a=cross(dy,n),b=cross(n,dx);
 float det=dot(dx,a);
 vec3 grad=sign(det)*(dFdx(height)*a+dFdy(height)*b);
 return normalize(max(abs(det),1.e-10)*n-grad);
}
vec4 hidePigment(vec3 c,vec3 p){
 float x=p.x,y=p.y,z=p.z;
 vec3 warp=p+.0067*cos(p.yzx*44.+p.zxy*9.)+.0021*sin(p.zxy*119.+p.xyz*35.);
 vec3 w=pow(abs(normalize(hideDirection)),vec3(3.));
 w/=max(.001,w.x+w.y+w.z);
 float grain=hidePattern(warp*vec3(1.831,2.218,1.628),w);
 float pores=hidePattern(warp*vec3(3.32,4.27,3.54),w);
 float broad=sin(21.*z+7.*x+5.*sin(4.*y))*cos(31.*y+3.*x+1.6*sin(17.*z));
 float dots=sin(317.*y+241.*x+71.*z)*sin(251.*z+167.*x+131.*y);
 float pixel=max(length(dFdx(p)),length(dFdy(p)));
 float keep=1.-smoothstep(.004,.012,pixel);
 float height=.611*grain+.387*pores-.68;
`;

const elephant = `
 float ivory=smoothstep(.506,.66,z)*smoothstep(.085,.132,abs(x))*(1.-smoothstep(.121,.211,y));
 float trunk=smoothstep(.506,.642,z)*(1.-smoothstep(.055,.179,abs(x)))*(1.-smoothstep(.187,.395,y));
 float ear=smoothstep(.221,.456,abs(x))*smoothstep(-.123,.202,z);
 float ankle=smoothstep(.299,.506,-y)*(1.-smoothstep(.431,.706,z));
 float furrow=sin(69.*y+7.*z+37.*x*x+.94*sin(27.*z+11.*x)+.691*broad);
 float chain=sin(138.*y+8.*z+21.*abs(x)+1.61*sin(23.*y+11.*z)+.311*furrow);
 float rim=sin(132.*length(vec2(abs(x)-.212,y-.357))+.99*broad);
 float wrinkles=.5*(furrow+.5*chain)*(trunk+.81*ankle)+.16*rim*ear;
 float fold=cos(warp.z*57.+8.*x+8.81*y+1.37*sin(y*13.+x*4.));
 float dust=.549+.151*broad+.207*sin(x*14.+z*7.+y*4.)+.157*grain;
 float value=.742+.319*height+.107*wrinkles+.041*fold+.029*dots*keep;
 vec3 tint=mix(vec3(.709,.764,.779),vec3(.997,.821,.708),dust);
 tint=mix(tint,vec3(.998,.746,.687),.65*ear*smoothstep(.373,.593,abs(x)));
 vec3 dry=c*tint*value;
 dry+=vec3(.026,.019,.011)*dust*ankle;
 height=(height*.00172+.00189*wrinkles+.00127*fold)*keep;
 return vec4(mix(dry,c,ivory),height*(1.-ivory));
}
`;
const hippo = `
 float lip=smoothstep(.587,.874,z)*(1.-smoothstep(.23,.359,y));
 float cheek=smoothstep(.158,.244,abs(x))*smoothstep(.384,.645,z);
 float rose=.31*lip+.26*cheek+.17*smoothstep(.179,.582,-y);
 float neck=sin(62.*z+4.42*cos(7.*y+5.*x)+1.89*grain);
 float shoulder=1.-smoothstep(.037,.174,abs(z-.241));
 float value=.934+.114*height+.029*neck*shoulder+.057*broad+.053*dots*keep;
 vec3 pink=c*vec3(1.413,.86,.784)+vec3(.045,.007,.002);
 vec3 skin=mix(c,pink,rose);
 return vec4(skin*value,(height*.00073+.000511*shoulder*neck+.0003*broad)*keep);
}
`;
export function thickHide(source, id) {
  if (id !== "elephant" && id !== "hippo") return;
  const map = cracks();
  const dry = id === "elephant";
  source.material.addEventListener("dispose", () => map.dispose());
  source.material.roughness = dry ? 0.947 : 0.514;
  source.material.metalness = 0.016;
  return (shader) => {
    shader.uniforms.hideCracks = { value: map };
    shader.vertexShader =
      "varying vec3 restHide,hideDirection;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n restHide=position;hideDirection=normal;",
      );
    shader.fragmentShader =
      surface +
      (dry ? elephant : hippo) +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n vec4 hide=hidePigment(diffuseColor.rgb,restHide);diffuseColor.rgb=hide.rgb;",
        )
        .replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\n normal=wrinkledNormal(-vViewPosition,normal,hide.w);",
        );
  };
}
