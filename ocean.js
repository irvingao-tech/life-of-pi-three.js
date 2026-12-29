import * as T from 'three'
import {rand,mesh,tau,group} from './model.js'
const common=`
uniform float t,burst,fall;
varying vec3 P;
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float height(vec2 p){
 float d=length(p-vec2(1.3,-1.35));
 return .029*sin(2.7*p.x+3.1*p.y+t*1.9635)+.021*cos(5.*p.y-2.*p.x-t*2.3562)
 +.026*noise(p*4.+sin(t*1.57))+.052*burst*sin(7.*d-5.*t)*exp(-.3*d)
 +.13*fall*sin(5.*d-15.*(t-8.36))*exp(-.76*abs(d-(t-8.36)*3.));
}`
const vert=common+`
void main(){
 P=position;P.y=height(P.xz);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}`
const frag=common+`
uniform sampler2D reflection;
uniform mat4 projection;
uniform vec3 localEye;
float chop(vec2 p){
 vec2 a=p*vec2(4.,8.)+vec2(.4,-.6)*sin(t*1.57);
 float v=noise(a);a=mat2(1.8,1.4,-1.4,1.8)*a;
 v+=.37*noise(a+v*.65+cos(t*1.9635));v+=.115*noise(a*2.7+v);return v;
}
void main(){
 vec2 p=P.xz;float d=length(p-vec2(1.3,-1.35));float n=chop(p);
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 if(N.y<0.)N=-N;
 N=normalize(N+vec3((n-chop(p+vec2(.023,0.)))*.84,0.,(n-chop(p+vec2(0.,.023)))*.77));
 vec3 V=normalize(localEye-P),R=reflect(-V,N);
 float f=pow(1.-max(dot(V,N),0.),4.);
 float ray=pow(max(0.,dot(R,normalize(vec3(.25,.55,-1.)))),18.);
 float glint=pow(max(0.,dot(R,normalize(vec3(-.45,.32,-1.)))),100.);
 float swell=sin(d*5.-t*6.+n*3.);
 float ring=fall*exp(-1.2*abs(d-(t-8.36)*3.));
 vec2 along=p-vec2(-.74,-1.65);
 float qFront=clamp(dot(along,vec2(4.45,2.77))/27.4754,0.,1.);
 float distFront=length(along-qFront*vec2(4.45,2.77));
 float ageFront=t-7.29-qFront*.83;
 float contact=smoothstep(.04,.61,ageFront)*(1.-smoothstep(.68,1.9,ageFront));
 float whitewater=contact*exp(-2.9*abs(distFront-(.48+.43*ageFront+.16*n)));
 float foam=.86*whitewater+burst*exp(-2.1*abs(d-1.05))+.55*ring;
 float streak=noise(p*1.2+n*.6+sin(t*.785)*.45);
 float fire=pow(streak,8.)*(.7+1.4*smoothstep(.88,1.2,n));
 float spark=step(.996,hash(floor(p*84.)))*streak;
 vec3 c=vec3(.032,.32,.48)*whitewater*(.39+n)+vec3(.004,.041,.093)+vec3(.011,.092,.15)*f+vec3(.038,.176,.25)*ray+vec3(.26,.54,.68)*glint;
 c+=vec3(.014,.26,.51)*(fire+spark+foam*(.52+.35*swell)+.45*ring);
 c+=vec3(.36,1.,1.)*smoothstep(.87,1.5,n+.28*swell)*foam*2.;
 c+=vec3(.02,.28,.43)*burst*exp(-.46*abs(p.x-1.3))*max(0.,n-.45);
 c+=vec3(.03,.32,.45)*smoothstep(7.9,8.,length(p));
 float plankton=noise(p*2.+n*.53+cos(t*1.57));
 c+=vec3(.062,.37,.64)*pow(plankton,6.)*step(.87,hash(floor(p*54.)));
 c+=vec3(.01,.1,.21)*exp(-.17*d);
 vec2 boat=mat2(.94,-.33,.33,.94)*(p-vec2(-4.74,1.));
 vec2 raft=mat2(.97,.23,-.23,.97)*(p-vec2(-1.98,3.36));
 float hull=2.5*min(length(boat*vec2(.80,2.2)),length(raft*vec2(.83,1.13)));
 vec4 q=projection*vec4(P.x,0.,P.z,1.);
 vec2 uv=.5+.5*q.xy/q.w+N.xz*vec2(.034,.068);
 vec3 mirror=texture2D(reflection,clamp(uv,.001,.999)).rgb;
 c+=sqrt(max(mirror-vec3(.001,.003,.008),vec3(0.)))*(.42+.26*f);
 float arc=sin(7.5*d-5.6*t+n*1.8);
 float wake=exp(-1.5*abs(d-1.7*(t-4.12)))*burst+ring;
 c+=vec3(.018,.36,.52)*wake*smoothstep(.43,1.,arc)*(.31+.72*n);
 c*=.43+.57*smoothstep(.65,1.23,hull);
 c+=vec3(.14,.41,.46)*exp(-11.*abs(hull-.97))*n*n;
 gl_FragColor=vec4(c,1.);
}`
export function ocean(scene){
 const u={t:{value:0},burst:{value:0},fall:{value:0},reflection:{value:null},projection:{value:null},localEye:{value:null}}
 let g=new T.CircleGeometry(8,256)
 // Concentric rings avoid the stretched triangles of a triangle fan.
 let a=[],idx=[],k=384
 for(let i=0;i<=154;i++)for(let j=0;j<k;j++){
 let r=8*i/154,b=tau*j/k;a.push(r*Math.cos(b),0,r*Math.sin(b))
 let l=i*k+j,q=i*k+(j+1)%k;if(i)idx.push(l-k,q,l,q,l-k,q-k)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx)
 mesh(scene,g,new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide}))
 mesh(scene,new T.CylinderGeometry(8,8,1.39,256,1,true),new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,transparent:true,depthWrite:false,
 vertexShader:common+`void main(){P=position;if(P.y>0.)P.y=.695+height(P.xz);gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`,
 fragmentShader:common+`void main(){float a=noise(P.xz*1.5+P.y+sin(t*.785)*.5);float h=clamp(P.y+.695,0.,1.4);gl_FragColor=vec4(vec3(.005,.047,.112)+vec3(.01,.22,.39)*a*a*h,.51);}`}),0,-.695)
 mesh(scene,new T.CylinderGeometry(8.04,7.98,.23,256),0x142336,0,-1.48)
 for(let y of [-1.37,-1.57])mesh(scene,new T.TorusGeometry(8,.017,8,256),new T.MeshBasicMaterial({color:y===-1.37?0x51e7ff:0x44759a}),0,y).rotation.x=Math.PI/2
 const bloom=group(scene)
 let canvas=document.createElement('canvas');canvas.width=256;canvas.height=320
 let ctx=canvas.getContext('2d')
 let light=ctx.createRadialGradient(128,110,0,128,110,128)
 light.addColorStop(0,'#72dfffaa');light.addColorStop(1,'#305bff00');ctx.fillStyle=light;ctx.fillRect(0,0,256,300)
 for(let j=0;j<50;j++){
 let x=rand()*122+67;ctx.strokeStyle='rgba(126,194,255,'+(.2+rand()*.4)+')';ctx.beginPath();ctx.moveTo(x,116)
 ctx.bezierCurveTo(x-42,150,x+58,174,x-50+rand()*75,169+rand()*140);ctx.stroke()
 }
 for(let j=0;j<22;j++){
 ctx.beginPath();ctx.ellipse(128,119,87*Math.cos(j*.069),69,0,Math.PI,tau)
 ctx.strokeStyle='#8edbff66';ctx.lineWidth=1.6;ctx.stroke()
 }
 ctx.beginPath();ctx.ellipse(128,119,87,69,0,Math.PI,tau);ctx.fillStyle='#777cff99';ctx.fill()
 ctx.lineWidth=3;ctx.strokeStyle='#a2eaff';ctx.stroke()
 for(let j=0;j<4;j++){ctx.beginPath();ctx.ellipse(128+14*Math.cos(j*1.57),91+8*Math.sin(j*1.57),10,6,0,0,tau);ctx.stroke()}
 let map=new T.CanvasTexture(canvas)
 let jellies=Array.from({length:105},(_,i)=>{
 let a=tau*rand(),r=6+rand()*1.85,s=.21+rand()**2*.66
 let o=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,opacity:.29+rand()*.47,depthWrite:false}))
 bloom.add(o);return {o,a,r,s}
 })
 return (t,b,f,show,reflection,projection,eye)=>{
 u.reflection.value=reflection;u.projection.value=projection;u.localEye.value=eye
 u.t.value=t;u.burst.value=b;u.fall.value=f;bloom.visible=show
 jellies.forEach(({o,a,r,s},i)=>{
 let phase=t*1.9635+i,angle=a+.034*Math.cos(t*.3927+i)
 o.position.set(r*Math.sin(angle),-.72+.27*Math.sin(phase*.8),r*Math.cos(angle))
 o.scale.set(s*(.87+.12*Math.cos(phase)),s*1.24,1);o.material.rotation=.2*Math.sin(phase*.6)
 })
 }
}
export function spray(scene){
 const geom=new T.BufferGeometry(),a=[]
 for(let i=0;i<68000;i++)a.push(rand(),rand(),rand(),rand())
 geom.setAttribute('data',new T.Float32BufferAttribute(a,4))
 geom.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(a.length/4*3),3))
 const edges=`uniform vec3 left[21],right[21],oldLeft[21],oldRight[21];
 vec3 edgePoint(float x,float side,float age){
  float f=x*20.;int i=min(int(f),19);
  float k=f-float(i);
  vec3 now=side>0.?mix(right[i],right[i+1],k):mix(left[i],left[i+1],k);
  vec3 past=side>0.?mix(oldRight[i],oldRight[i+1],k):mix(oldLeft[i],oldLeft[i+1],k);
  return mix(now,past,smoothstep(0.,.61,age));
 }`
 let u={left:{value:null},right:{value:null},oldLeft:{value:null},oldRight:{value:null},t:{value:0},lift:{value:0},power:{value:0},impact:{value:0},px:{value:1}}
 let m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec4 data;${edges}uniform float t,lift,power,impact,px;varying float alpha;varying float foggy;
 void main(){
 float a=data.x*6.28318,s=fract(data.y+t*.71),r=.60+s*(.29+data.z*1.21),h=4.*s*(1.-s);
 float force=max(power,impact);
 vec3 p=vec3(1.3+r*cos(a)+impact*1.4,h*(.12+data.z*data.z*(1.6+.81*sin(a*5.))+data.x*.25)*force,-1.35+r*sin(a));
 if(t>7.29+data.x*.83+data.y*.50 && data.w<.42){
 // Successive impacts along the near flank. The first spray falls back
 // across the body before the narrow wake over the trailing flukes.
 float q=data.x;
 float age=t-(7.29+q*.83+data.y*.50);
 float e=fract(data.w*43.1);
 float k=fract(data.z*53.7);
 float plume=.5+.5*sin(28.*q+1.3*sin(64.*q));
 float vy=(3.6+2.9*data.z+1.61*plume)*(1.-.24*q);
 float radius=(e-.46)*(.73+max(0.,age)*1.88);
 p.x=-.74+q*4.45-.48*radius+age*(k-.5);
 p.z=-1.65+q*2.77+.73*radius+.72+age*.46;
 p.y=age*(vy-5.15*age);
 force=step(.0,age)*(.49+.56*plume)*(.95-.21*q)*smoothstep(7.29,7.8,t);
 }else if(data.w<.53){
 float d=data.z>.5?1.:-1.;float x=fract(data.z*2.);
 p=edgePoint(x,d,s);
 p.y-=3.6*s*s;
 p.x+=(data.w-.265)*s*1.77+.05*sin(82.*x+t*2.);
 p.z+=sin(a)*(.035+s*.25);
 force=lift*lift*(.34+.26*sin(62.*x+3.*sin(9.*x)));
 }else if(data.w<.81){
 // Two expanding clouds of aerated spray around the emerging shoulders.
 float side=data.w>.67?1.:-1.;
 float angle=6.28318*data.x;
 float jet=pow(.5+.5*sin(9.*angle+2.2*sin(angle*3.)),2.);
 float span=.41+(.44+data.z*.84)*s;
 float crest=smoothstep(5.9,7.36,t)*(1.-smoothstep(7.62,8.48,t));
 p=vec3(1.82+side*(span+.32*sin(angle)),h*(.42+1.68*jet+data.z*data.z*2.12),-.19+cos(angle)*(1.34+s*.75));
 p.y*=force*(.19+crest*.46+.32*impact);
 p.z-=.72;
 p.x+=1.16*(1.-smoothstep(4.,6.5,t));
 p.x-=.48*crest;
 if(impact>.0){
  // Ballistic spray with independent launch times, velocities and origins.
  float r1=fract(data.z*171.43),r2=fract(data.w*87.1);
  float age=t-8.21-data.z*.76;
  float speed=.42+3.6*data.y;
  float dist=age*speed;
  float up=2.1+4.2*r1+.7*sin(a*7.);
  float altitude=age*(up-3.58*age)*.76;
  vec3 fan=vec3(1.04+dist*cos(a)*.86+(r2-.5)*2.5,altitude,-1.35+dist*sin(a)+(fract(r1*91.)-.5)*2.25);
  float launch=smoothstep(8.2,8.78,t);
  p=mix(p,fan,launch);
  force*=1.-.31*launch;
 }
 p.x+=.19*sin(11.*s+angle);
 }else if(data.w>.84 && t>8.3){
 float age=t-8.31-data.y*.38;
 float range=.42+age*(.42+data.z*1.83);
 float arc=age*(2.35+fract(57.*data.z)*3.4-5.1*age);
 p=vec3(3.53+.92*range*cos(a),arc*.68,1.02+.97*range*sin(a));
 force*=.72*step(0.,age);
 }else if(data.w>.84){
 p.x+=cos(a)*s*impact*1.65;p.z+=sin(a)*s*impact*1.65;
 p.y+=impact*h*data.z*2.;
 }
 foggy=max(step(.96,data.w),step(.76,data.w)*step(data.w,.81));if(t>7.29+data.x*.83+data.y*.50&&data.w<.42)foggy=step(.73,fract(data.y*27.));alpha=mix(1.,.009,foggy)*step(length(p.xz),7.92)*step(.01,p.y)*force*(.23+.6*data.x)*(1.-s*.6);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;gl_PointSize=px*mix(.68+data.y*data.y*2.14,32.,foggy)*22./(-mv.z);
 }`,fragmentShader:`varying float alpha;varying float foggy;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(.17,.77,1.),vec3(.025,.47,.92),foggy),alpha*(1.-smoothstep(.05,.5,d)));}`})
 const veils=[-1,1].map(dir=>{
 let material=new T.ShaderMaterial({
  uniforms:{...u,dir:{value:dir}},
  transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:common+`
  ${edges}uniform float dir;varying vec2 U;
  void main(){
   U=uv;float x=uv.x,s=1.-uv.y;
   P=edgePoint(x,dir,s*.55);
   P.y-=s*(2.89+1.08*sin(19.*x+t));
   P.x+=s*(.12*sin(t*3.+x*14.)+.19*dir);
   P.z+=s*.37*sin(21.*x+t*2.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
  }`,
  fragmentShader:common+`
  varying vec2 U;uniform float lift;
  void main(){
   if(P.y<.02)discard;
   vec2 coord=vec2(U.x*21.,U.y*3.+t*3.);
   float f=noise(coord)+.52*noise(coord*vec2(4.,2.))+.26*noise(coord*11.);
   float a=smoothstep(.64,1.5,f)*pow(U.y,1.35)*lift*lift;
   gl_FragColor=vec4(.087,.59,.9,a*.65);
  }`
 })
 let veil=mesh(scene,new T.PlaneGeometry(1,1,100,36),material)
 veil.frustumCulled=false;return veil
 })
 // A transient sheet of entrained water rolls over the exposed flank.
 const sheet=new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:common+`
   varying vec2 st;
   varying float strength;
   void main(){
    st=uv;
    float q=uv.x;
    float a=t-7.03-.62*q;
    strength=smoothstep(.02,.65,a)*(1.-smoothstep(1.27,2.02,a));
    float ridge=exp(-pow(abs((q-.53)*5.),2.));
    float crest=1.48+1.92*ridge+.88*noise(vec2(q*10.,t*1.6))+.37*noise(vec2(q*35.,t*3.));
    float h=uv.y*strength*crest;
    float waviness=noise(vec2(q*12.,h*1.4+t*3.));
    P=vec3(-1.57+q*5.95-.22*h+.21*waviness,h-.06,
     -1.54+q*2.78+.83+.17*h+.42*waviness);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
   }`,
  fragmentShader:common+`
   varying vec2 st;
   varying float strength;
   void main(){
    if(P.y<.0)discard;
    vec2 uv=vec2(st.x*11.,P.y*1.2+t*3.);
    float a=noise(uv);
    float n=.53*a+.27*noise(uv*3.1+a)+.15*noise(uv*8.6)+.13*noise(uv*26.);
    float edge=smoothstep(.0,.19,st.x)*(1.-smoothstep(.79,1.,st.x));
    float fog=smoothstep(.11,.8,n)*(1.-smoothstep(.49,1.,st.y));
    float jet=exp(-pow(abs((st.x-.53)*6.),2.));
    gl_FragColor=vec4(.024,.62,.92,edge*strength*fog*(.82+.86*jet));
   }`
 })
 const curtain=mesh(scene,new T.PlaneGeometry(1,1,132,46),sheet)
 curtain.frustumCulled=false
 let cloud=new T.Points(geom,m);cloud.frustumCulled=false;scene.add(cloud)
 return (t,l,b,f,px,on,fins)=>{
  veils.forEach(v=>{v.visible=on&&l>.05})
  curtain.visible=on&&t>7.03&&t<9.7
  cloud.visible=on
  const [left,right]=fins.map(fin=>fin.userData)
  u.left.value=left.world;u.right.value=right.world
  u.oldLeft.value=left.past;u.oldRight.value=right.past
  u.t.value=t;u.lift.value=l;u.power.value=b;u.impact.value=f;u.px.value=px
 }
}
