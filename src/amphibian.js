// Pigmentation in object space follows the mesh through every camera angle.
export function amphibian(mesh, id) {
  const mat = mesh.material;
  mat.customProgramCacheKey = () => id + "-dermis";
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 skinPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n skinPos=position;",
      );
    shader.fragmentShader =
      "varying vec3 skinPos;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
   #include <map_fragment>
   vec3 p=skinPos,c=diffuseColor.rgb;
   float m=dot(c,vec3(.27,.62,.11));
   float grain=sin(269.*p.x+85.*p.z)*cos(303.*p.z+202.*p.y);
   float variation=sin(p.x*11.+3.*sin(4.*p.z))+sin(19.*p.y+12.*p.z)*cos(12.*p.x-7.*p.y)+.38*grain;
   float flecks=sin(29.*p.z+11.*p.x+variation)*sin(23.*p.x+22.*p.y-variation*.48);
   float dorsal=smoothstep(-.23,.23,p.y);
   ${
     id === "frog"
       ? `
   float skin=smoothstep(.02,.115,c.g-min(c.b,c.r))*smoothstep(.0,.038,c.g-c.r);
   vec3 pigment=m*mix(vec3(.33,1.08,.12),vec3(.81,.98,.195),smoothstep(-1.,1.,variation));
   float blotch=smoothstep(.58,.8,flecks+.09*grain);
   pigment*=1.-.59*blotch*dorsal;
   pigment*=1.+grain*.065;
   diffuseColor.rgb=mix(c,pigment,skin);
   `
       : `
   vec3 pigment=mix(c,c*vec3(1.09,.93,.84),.76);
   float blotch=smoothstep(.05,.79,flecks+.19*variation);
   diffuseColor.rgb=pigment*(1.+.11*grain-.41*blotch*dorsal);
   `
   }
  `,
      );
  };
}
