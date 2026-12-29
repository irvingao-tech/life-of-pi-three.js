// Local-space patina stays attached as the boat rolls or the whale twists.
export function weather(scene) {
 const done=new Set()
 scene.traverse(o=>{
  const m=o.material
  if(!m?.isMeshStandardMaterial||done.has(m))return
  done.add(m)
  m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;')
   shader.fragmentShader=`
   varying vec3 localP;
   float grainHash(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
   }
   float grain(vec3 p){
    vec3 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);
    vec3 e=vec3(1.,0.,0.);
    return mix(mix(mix(grainHash(i),grainHash(i+e),f.x),
     mix(grainHash(i+e.yxz),grainHash(i+e.xxy),f.x),f.y),
     mix(mix(grainHash(i+e.yyx),grainHash(i+e.xyx),f.x),
     mix(grainHash(i+e.yxx),grainHash(i+1.),f.x),f.y),f.z);
   }
   `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q=localP*vec3(7.,4.,7.);
   float mottling=.48*grain(q)+.28*grain(q*3.4)+.16*grain(q*9.)+.08*grain(q*18.);
   diffuseColor.rgb*=.43+.96*mottling;
   diffuseColor.rgb*=.77+.34*grain(q*vec3(8.,2.,9.));
   diffuseColor.rgb+=.046*smoothstep(.64,.82,mottling);
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor*(.51+.84*mottling),.12,.97);
   `)
  }
 })
}
