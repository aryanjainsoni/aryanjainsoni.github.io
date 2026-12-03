// REAL 3D FIRE for the Sādhana kund (Kund3D.astro). No video, no sprites: a WebGL shader ray-marches a turbulent flame volume
// standing in the pit, so the flame turns, leans and hides behind the walls with the kund from any angle (engine: vol.ts).
// Also: 3D sparks, a soft halo, and --fl (flicker light) on the kund.
import { volume, NOISE, hash } from './vol';
const FS = `precision highp float;
${NOISE}
varying vec2 v; uniform float T,PW,S,Z,F; uniform vec3 E; uniform mat3 M; uniform vec2 J; uniform vec4 K[12];
const float TOP=-.357, EMB=-.227;                       // kund units: 1 = its width, y down, centre = 0
float fbm(vec3 p){ return ns(p)*.54+ns(p*2.1+7.1)*.29+ns(p*4.6+3.7)*.17; }
// flame density and heat at a point of the kund
vec2 flame(vec3 p){
  float y=EMB-p.y; float HT=mix(.5,1.12,PW); float h=y/HT; if(h<-.02||h>1.1) return vec2(0.);
  float t=T*(1.25+.35*PW);
  vec3 q=p;                                             // whole-body sway, more at the tip
  q.x+=(ns(vec3(h*1.7-t*1.1,t*.35,3.))-.5)*.34*h; q.z+=(ns(vec3(8.,h*1.7-t*1.15,t*.3))-.5)*.34*h;
  float r=length(q.xz); float R=.27*pow(clamp(1.-h,0.,1.),.7)*(.86+.42*smoothstep(0.,.2,h)*(1.-h)); float d=1.-r/max(R,.012);
  if(d+.3*(1.6+3.3*h)-h*.22+.08<0.) return vec2(0.);     // too far out for any tongue: skip the noise
  vec3 w=vec3(q.x*6.6,y*3.3-t*2.7,q.z*6.6);            // turbulence streams upward, stretched like real tongues
  vec2 c=vec2(ns(w*.8+11.),ns(w*.8+31.))-.5; float n=fbm(w+vec3(c.x*1.9,(c.x+c.y)*.7,c.y*1.9));
  d+=(n-.5)*(1.6+3.3*h)-h*.22+.08;
  float e=smoothstep(.0,.26,d)*smoothstep(-.02,.05,h)*smoothstep(1.08,.7,h);
  return vec2(e,clamp(d*1.08+.1-h*.3,0.,1.2)); }
vec3 hot(float k){ vec3 c=mix(vec3(.75,.07,.008),vec3(1.,.29,.03),smoothstep(0.,.3,k)); c=mix(c,vec3(1.,.52,.08),smoothstep(.25,.62,k)); return mix(c,vec3(1.,.8,.36),smoothstep(.62,1.1,k)); }
void main(){
  vec3 P=vec3(v.x*S,-v.y*S,Z); vec3 ro=M*E, rd=normalize(M*(P-E)); vec3 iv=1./(rd+vec3(1e-5));
  // the solid kund: rays stop on it, unless they come in through the mouth
  vec3 a=(vec3(-.5,TOP,-.5)-ro)*iv,b=(vec3(.5,.357,.5)-ro)*iv,lo=min(a,b),hi=max(a,b);
  float n0=max(max(lo.x,lo.y),lo.z),f0=min(min(hi.x,hi.y),hi.z),tm=1e3;
  if(n0<f0&&f0>0.){ tm=n0; vec3 e=ro+rd*n0; if(e.y<TOP+.002&&max(abs(e.x),abs(e.z))<.425) tm=(EMB-ro.y)*iv.y; }
  vec3 col=vec3(0.); float al=0.;
  // flame volume
  a=(vec3(-.38,EMB-1.2,-.38)-ro)*iv; b=(vec3(.38,EMB,.38)-ro)*iv; lo=min(a,b); hi=max(a,b);
  float t0=max(max(lo.x,lo.y),lo.z),t1=min(min(min(hi.x,hi.y),hi.z),tm);
  if(t1>t0){ float ds=(t1-t0)/26.; float t=t0+ds*fract(sin(dot(gl_FragCoord.xy+J,vec2(12.9898,78.233)))*43758.5453);
    for(int i=0;i<26;i++){ vec3 p=ro+rd*t; vec2 f=flame(p); if(f.x>.002){ float k=f.x*ds; vec3 c=hot(f.y); float tr=1.-al;
        col+=tr*c*k*(7.+20.*f.y*f.y); al+=tr*(1.-exp(-k*12.)); } t+=ds; if(al>.985) break; } }
  // halo: the air glowing round the fire
  vec3 ax=vec3(0.,EMB-.3-.12*PW,0.)-ro; float tc=dot(ax,rd); vec3 c0=ax-rd*tc; float hd=dot(c0,c0);
  float fl=.8+.4*F; float edge=smoothstep(1.,.55,length(v));
  vec3 halo=vec3(1.,.36,.08)*exp(-hd*9.)*.2*fl*PW*edge; if(tm<tc) halo*=.45; col+=halo; 
  // sparks: they ride the hot air up, curl, cool and die
  for(int i=0;i<12;i++){ vec4 k=K[i]; vec3 s3=k.xyz-ro; float st=dot(s3,rd); vec3 m=s3-rd*st; float d2=dot(m,m); if(k.w>=1.||d2>.004||st>tm) continue;
    float sz=.0058*(1.-.5*k.w); col+=mix(vec3(1.,.8,.4),vec3(1.,.28,.04),k.w)*(exp(-d2/(sz*sz))+.12*exp(-d2/(sz*sz*14.)))*2.4*(1.-k.w)*edge; }
  col=1.-exp(-col*1.25); col=pow(col,vec3(.92));
  float o=clamp(max(max(col.r,col.g),col.b),0.,1.); gl_FragColor=vec4(col,max(o,al*.8*o)); }`;

document.querySelectorAll<HTMLElement>('[data-fire]').forEach((host) => {
  const full = host.dataset.fire === 'full', K = new Float32Array(48); let pw = full ? 1 : .5;
  volume(host, full, FS, ['PW', 'K', 'F'], ({ gl, U, T, dt, big }) => {
    pw += ((big ? 1 : .62) - pw) * Math.min(1, dt / .26);
    for (let i = 0; i < 12; i++) { // sparks ride the hot air up, curl, cool and die (x, y, z, age 0..1 in kund units)
      let ph = T * (.32 + .4 * hash(i + 3)) + hash(i); const id = Math.floor(ph); ph -= id; const q = i * 13 + id * 7, a = hash(q) * 6.283 + ph * 3 * (hash(q + 1) - .5), r = .07 + .26 * ph * hash(q + 2);
      K.set([Math.cos(a) * r + .03 * Math.sin(T * 6 + q), -.277 - ph * (.7 + .6 * hash(q + 4)), Math.sin(a) * r, hash(q + 9) > pw * .95 ? 1 : ph], i * 4); }
    gl.uniform1f(U.PW, pw); gl.uniform4fv(U.K, K); gl.uniform1f(U.F, .5 + .3 * Math.sin(T * 9.1) * Math.sin(T * 5.3) + .2 * Math.sin(T * 17.7));
    if (big) host.style.setProperty('--fl', (pw * (.55 + .25 * Math.sin(T * 9.1) * Math.sin(T * 5.3) + .2 * Math.sin(T * 17.7 + Math.sin(T * 3.1) * 2))).toFixed(2));
  });
});
