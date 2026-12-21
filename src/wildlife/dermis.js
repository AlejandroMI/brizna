// Skin scale and granule masks are evaluated in the rest pose. Triplanar
// blending keeps scale edges attached around curved limbs and across UV seams.
const finishes = {
  // frequency, pigment contrast, bump strength, material roughness
  frog: [68, 0.154, 0.0019, 0.431],
  toad: [27, 0.348, 0.0074, 0.791],
  turtle: [76, 0.236, 0.0023, 0.604],
  gecko: [68, 0.31, 0.0034, 0.647],
  lizard: [53, 0.295, 0.0033, 0.731],
  iguana: [61, 0.343, 0.0039, 0.682],
  croc: [27, 0.391, 0.0063, 0.706],
  snake: [49, 0.283, 0.0034, 0.56],
  axolotl: [83, 0.068, 0.0011, 0.394],
  salamander: [92, 0.119, 0.0014, 0.365],
  newt: [71, 0.134, 0.0019, 0.421],
};
const variants = {
  frog: `
  float cheek=smoothstep(.372,.571,z)*smoothstep(.261,.453,abs(x));
  float face=smoothstep(.293,.413,y)*(1.-smoothstep(.586,.618,y));
  c=mix(c,c*vec3(.474,.489,.31),cheek*face*.487);
  float freckles=smoothstep(.551,.819,spots);
  c*=1.-.39*freckles*smoothstep(-.183,.414,y);
  c=mix(c,c*vec3(1.16,1.016,.87),.54+.33*flow);
  float lower=(1.-smoothstep(-.462,.151,y))*smoothstep(.226,.531,z)*(1.-smoothstep(.196,.461,abs(x)));
  c=mix(c,c*vec3(1.29,1.127,1.16)+vec3(.073,.057,.044),lower);
  float cream=smoothstep(.71,.91,-N.y)*smoothstep(.54,.77,-y)*(1.-smoothstep(.269,.5,abs(x)));
  c=mix(c,vec3(.448,.512,.226),cream*.731);
  c=mix(c,vec3(.091,.141,.032)*(.894+.274*flow+.113*spots),1.-smoothstep(-.703,-.478,y+.145*(1.-smoothstep(.231,.422,abs(x)))));
 `,
  toad: `
  float mottle=smoothstep(.273,.65,spots);
  float spine=1.-smoothstep(.009,.051,abs(x+.014*sin(z*18.)));
  c*=1.-.61*mottle*smoothstep(-.437,.34,y);
  c=mix(c,c*vec3(1.44,1.32,1.09),spine*smoothstep(.11,.41,y));
  c*=1.+.117*sin(81.*z+68.*x)*sin(72.*y+76.*z);
  float flank=1.-smoothstep(.361,.597,z);
  float dorsal=smoothstep(-.612,-.234,y);
  float marks=sin(21.*x+11.*y+.88*sin(14.*z)+.12*pores)*cos(28.*z-17.*y+.814*cos(36.*x));
  float islands=smoothstep(.143,.592,marks+.25*flow+.39*spots);
  c=mix(c,c*vec3(.352,.321,.213),islands*dorsal*flank);
  c=mix(c,c*vec3(.647,.721,.673),flank*(.37+.224*spots+.275*flow));
  c=mix(c,c*vec3(1.221,1.197,1.139),flank*smoothstep(.413,.586,-y));
 `,
  gecko: `
  float tail=1.-smoothstep(-.498,-.317,z);
  float upper=smoothstep(-.251,.032,y-.241*z);
  float coat=(1.-tail)*upper*(1.-smoothstep(.711,.883,z+.29*(x-.468)));
  float leopard=sin(28.*x+8.*y+1.16*sin(17.*z))
             *cos(31.*z+12.*y+.69*cos(32.*x)+.451*sin(21.*y));
  float patches=smoothstep(.476,.679,max(leopard,spots*.713)+.036*pores);
  vec3 honey=mix(vec3(.592,.302,.044),vec3(.933,.693,.239),.536+.342*flow);
  c=mix(c,mix(mix(honey,c,.29),vec3(.039,.023,.014),patches),coat*.948);
  float pale=(1.-upper)*(1.-tail)*smoothstep(-.223,-.045,y);
  c=mix(c,vec3(.879,.79,.617),.544*pale);
 `,
  lizard: `
  float dorsal=smoothstep(-.044,.149,y);
  float back=sin(39.*x-26.*z+51.*y+2.*sin(z*16.));
  float flecks=smoothstep(.61,.915,spots);
  c=mix(c,c*vec3(.778,1.165,.947),dorsal);
  c*=1.-.164*back*dorsal-.484*flecks*dorsal;
 `,
  iguana: `
  float upper=smoothstep(-.234,.137,y);
  float stripe=sin(42.*z-14.*y+2.*sin(32.*x)+.314*sin(21.*z));
  float throat=smoothstep(.43,.673,z)*(1.-smoothstep(-.105,.18,y));
  float cushion=smoothstep(.394,.665,z);
  c*=mix(vec3(.876,1.07,1.13),vec3(1.59,1.12,.754),.5+.433*flow);
  c*=1.-.367*smoothstep(.179,.775,stripe)*(1.-cushion*.749);
  c=mix(c,c*vec3(1.939,.79,.682),throat*.847);
  c*=1.-.38*smoothstep(.499,.764,spots)*upper;
 `,
  croc: `
  float lower=1.-smoothstep(-.214,.196,y);
  float stripes=sin(31.*z+6.*x+3.1*flow);
  float body=1.-smoothstep(.32,.566,z);
  c*=1.-.39*body*smoothstep(.317,.835,stripes)*(1.-lower);
  c*=1.-.42*smoothstep(.299,.916,spots)*(1.-lower);
  c*=vec3(.878,.979,.878);
 `,
  turtle: `
  float shell=(1.-smoothstep(.449,.731,z))*smoothstep(-.212,.064,y);
  float ring=cos(93.*length(vec2(x+.013*spots,z))+.317*pores);
  c*=1.-.094*shell*ring;
  c*=mix(vec3(1.),vec3(1.119,1.07,.91),shell);
 `,
  axolotl: `
  float blush=smoothstep(.089,.243,abs(x+.171))*smoothstep(.463,.683,z);
  float freckle=smoothstep(.767,.96,spots+pores*.084)*smoothstep(.137,.308,y);
  c*=mix(vec3(.98,.981,.957),vec3(1.,.759,.821),.629*blush);
  c*=1.-.181*freckle;
 `,
  newt: `
  float freckle=smoothstep(.516,.872,spots)*smoothstep(-.042,.186,y);
  c*=1.-.45*freckle;
 `,
  salamander: `
  c*=1.-.097*spots;
 `,
};
const cells = `
float hexSkin(vec2 v){
 vec2 aspect=vec2(1.,1.7320508);
 vec2 a=mod(v,aspect)-.5*aspect;
 vec2 b=mod(v+.5*aspect,aspect)-.5*aspect;
 vec2 q=dot(a,a)<dot(b,b)?a:b;
 vec2 e=abs(q);
 float cell=max(.866025*e.x+.5*e.y,e.y);
 float radius=mix(length(q),cell,.522);
 return 1.-smoothstep(.238,.513,radius);
}
vec3 microNormal(vec3 surf,vec3 n,float h){
 vec3 dx=dFdx(surf),dy=dFdy(surf);
 vec3 a=cross(dy,n),b=cross(n,dx);
 float det=dot(dx,a);
 vec3 grad=sign(det)*(dFdx(h)*a+dFdy(h)*b);
 return normalize(max(abs(det),1.e-10)*n-grad);
}
`;
export function dermis(source, id) {
  const [freq, contrast, strength, roughness] = finishes[id];
  source.material.roughness = roughness;
  const vtx = "varying vec3 wildRest,wildN;\n";
  const color = `
   vec4 wildSkin=surfaceWild(diffuseColor.rgb,wildRest,wildN);
   diffuseColor.rgb=wildSkin.rgb;
 `;
  const round =
    id === "frog" || id === "toad" || id === "axolotl" || id === "newt";
  const glsl =
    cells +
    vtx +
    `
 vec4 surfaceWild(vec3 c,vec3 p,vec3 N){
   float x=p.x,y=p.y,z=p.z;
   float flow=.56*sin(17.*z+22.*y+sin(7.*x))+.44*cos(19.*x+11.*z);
   float spots=sin(47.*x+16.*y+2.14*sin(23.*z))*cos(59.*z+26.*y+1.81*sin(37.*x));
   float pores=sin(337.*x+81.*z)*sin(283.*z+297.*y);
   ${variants[id] || ""}
   vec3 q=p*${freq.toFixed(1)}+vec3(.39*flow,.481*flow,.586*flow);
   vec3 w=pow(abs(normalize(N)),vec3(5.));
   w/=max(.0001,w.x+w.y+w.z);
   float tile=dot(vec3(hexSkin(q.zy),hexSkin(q.xz),hexSkin(q.xy)),w);
   float pixel=max(length(dFdx(q)),length(dFdy(q)));
   float filterAmount=1.-smoothstep(.151,.814,pixel);
   float bumps=${round ? "mix(tile,.5+.397*spots+.073*pores,.664)" : "tile+.081*pores"};
   float height=(bumps-.5)*filterAmount;
   c*=1.+height*${(contrast * 0.547).toFixed(4)};
   return vec4(c,height*${(strength * (id === "croc" ? 0.292 : id === "turtle" ? 0.102 : 0.175)).toFixed(6)});
 }
 `;
  return (shader) => {
    shader.vertexShader =
      vtx +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n wildRest=position;wildN=normal;",
      );
    shader.fragmentShader =
      glsl +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n" + color,
        )
        .replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\n normal=microNormal(-vViewPosition,normal,wildSkin.w);",
        );
  };
}
