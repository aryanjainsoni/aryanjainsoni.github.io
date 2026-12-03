// WHAT FLIES OUT OF THE KHAZĀNĀ (Chest3D.astro): when the lid opens, golden light shafts burst from the pit and REAL 3D objects rise
// and float round the chest — a glowing gem, brass key, hourglass, jewelled crown, dumbbell, gold coins — plus a FOUNTAIN of gold coins and stardust. Close the lid
// and they are sucked back in. Every object is an exact 3D shape (SDF) lit with reflections in a WebGL shader; they turn with the
// chest and hide behind it (engine: vol.ts). Driven only by the lid's real angle, so hover, drag and the auto lid all just work.
import { volume, NOISE, hash } from './vol';
const FS = `precision highp float;
${NOISE}
varying vec2 v; uniform float T,S,Z,PX,L,A; uniform vec3 E; uniform mat3 M; uniform vec2 J; uniform vec4 O[9]; uniform mat3 R[9]; uniform vec4 K[20]; uniform vec4 C[16]; uniform vec3 D[16];
const float TOP=-.114;
float cyl(vec3 p,float r,float h){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float cap(vec3 p,float h,float r){ p.y-=clamp(p.y,-h,h); return length(p)-r; }
float box(vec3 p,vec3 b){ vec3 d=abs(p)-b; return min(max(d.x,max(d.y,d.z)),0.)+length(max(d,0.)); }
float tor(vec3 p,float R0,float r){ return length(vec2(length(p.xy)-R0,p.z))-r; }
vec3 crn(vec3 p){ float a=atan(p.z,p.x),r=length(p.xz); a=mod(a+.3927,.7854)-.3927; return vec3(r*cos(a),p.y,r*sin(a)); } // one of the crown's 8 points
float map(vec3 p,float id){
  if(id<.5){ float a=atan(p.z,p.x); a=mod(a+.3927,.7854)-.3927; float r=length(p.xz); vec2 q=vec2(r*cos(a),p.y);   // brilliant-cut gem
    return max(max(dot(q,vec2(.64,.768))-.62,dot(q,vec2(.78,-.626))-.6),p.y-.42); }
  if(id<1.5){ float d=min(tor(p-vec3(0.,.56,0.),.27,.075),tor(vec3(abs(p.x)-.2,p.y-.36,p.z),.12,.05));                // key
    d=min(d,cap(p+vec3(0.,.28,0.),.55,.065)); d=min(d,cyl(p-vec3(0.,.16,0.),.13,.035)); d=min(d,box(p-vec3(.17,-.74,0.),vec3(.14,.05,.035))); return min(d,box(p-vec3(.14,-.54,0.),vec3(.11,.05,.035))); }
  if(id<2.5){ vec3 q=vec3(p.x,abs(p.y),p.z); float d=cyl(q-vec3(0.,.8,0.),.5,.06)-.02; vec2 s=abs(p.xz); if(s.y>s.x) s=s.yx; // hourglass
    d=min(d,length(max(vec2(length(vec2(s.x-.42,s.y))-.04,q.y-.8),0.))); float r=.05+.29*smoothstep(0.,.42,q.y)*smoothstep(.95,.6,q.y); return min(d,max((length(p.xz)-r)*.7,q.y-.78)); }
  if(id<3.5){ float r=length(p.xz); vec3 q=crn(p); float a=abs(atan(q.z,q.x))/.3927; float d=max(abs(r-.6-.1*p.y)-.035,max(p.y-.5+.5*a,-.42-p.y))*.6; // crown
    d=min(d,length(vec2(r-.57,p.y+.4))-.075); d=min(d,length(vec2(r-.6,p.y+.06))-.04); d=min(d,length(q-vec3(.65,.56,0.))-.095); return min(d,length(q-vec3(.62,-.22,0.))-.1); }
  if(id<4.5){ vec3 q=vec3(abs(p.y),p.x,p.z); float d=cap(p.xyz,.6,.085); vec3 c=vec3(p.x,abs(p.y)-.56,p.z); d=min(d,cyl(c,.42,.1)-.03); return min(d,cyl(c-vec3(0.,.22,0.),.3,.07)-.03); } // dumbbell
  float r=length(p.xy),a=atan(p.y,p.x); float h=.07+.035*smoothstep(.7,.74,r)+.04*smoothstep(.03,-.03,r-.34-.2*abs(cos(a*4.)));              // coin with a lotus
  return cyl(p.xzy,.86,h)*.8; }
vec3 nrm(vec3 p,float id){ vec2 e=vec2(.006,-.006); return normalize(e.xyy*map(p+e.xyy,id)+e.yyx*map(p+e.yyx,id)+e.yxy*map(p+e.yxy,id)+e.xxx*map(p+e.xxx,id)); }
vec3 env(vec3 d){ // a dark hall: soft window light above, warm lamps at the sides, the chest's gold light below
  float w=smoothstep(.55,.8,-d.y)*(.5+.5*smoothstep(-.1,.1,sin(d.x*7.))); vec3 c=vec3(.07,.05,.045)+vec3(1.5,1.35,1.15)*w; c+=vec3(1.9,1.1,.45)*pow(max(d.y,0.),1.6)*(.5+L);
  c+=vec3(1.5,1.,.6)*smoothstep(.9,.98,dot(d,normalize(vec3(.8,-.25,.55))))*1.6+vec3(.6,.75,1.2)*smoothstep(.86,.97,dot(d,normalize(vec3(-.8,-.2,.5)))); return c+vec3(.3,.2,.12)*smoothstep(-.3,.3,d.z)*.5; }
bool hitB(vec3 ro,vec3 iv,vec3 lo,vec3 hi,out float n){ vec3 a=(lo-ro)*iv,b=(hi-ro)*iv,l=min(a,b),h=max(a,b); n=max(max(l.x,l.y),l.z); return n<min(min(h.x,h.y),h.z)&&n>0.; }
void main(){
  vec3 P=vec3(v.x*S,-v.y*S,Z),ro=M*E,rd=normalize(M*(P-E)),iv=1./(rd+vec3(1e-5)); float tm=1e3,n;
  if(hitB(ro,iv,vec3(-.5,TOP,-.29),vec3(.5,.404,.29),n)){ vec3 e=ro+rd*n; tm=(e.y<TOP+.002&&abs(e.x)<.43&&abs(e.z)<.226)?(TOP+.15-ro.y)*iv.y:n; }
  float ca=cos(A),sa=sin(A); vec3 h=vec3(0.,TOP,-.29); mat3 I=mat3(1.,0.,0., 0.,ca,-sa, 0.,sa,ca); vec3 lo=I*(ro-h),ld=I*rd; // the lid's round back hides things behind it
  if(hitB(lo,1./(ld+vec3(1e-5)),vec3(-.49,-.28,.07),vec3(.49,-.12,.51),n)) tm=min(tm,n);
  vec3 col=vec3(0.); float al=0.,best=tm,bi=-1.,bc=0.; vec3 bp,bd; mat3 bR; float bs=1.;
  for(int i=0;i<9;i++){ vec4 o=O[i]; if(o.w<.004) continue; vec3 oc=ro-o.xyz; float b=dot(oc,rd),c=dot(oc,oc)-o.w*o.w*1.12; float q=b*b-c; if(q<0.) continue; q=sqrt(q); if(-b-q>best) continue;
    mat3 r=R[i]; vec3 lp=(oc*r)/o.w,dr=rd*r; float t=(-b-q)/o.w,te=(-b+q)/o.w,id=float(i),px=PX/o.w,md=1e3,mt=t;
    for(int k=0;k<30;k++){ float d=map(lp+dr*t,id); if(d<md){ md=d; mt=t; } if(d<.0035||t>te) break; t+=d*.92; }
    float cv=clamp(1.-(md-.0035)/px,0.,1.); if(cv>.02&&mt*o.w<best&&(cv>=bc||cv>.6)){ best=mt*o.w; bi=id; bc=cv; bp=lp+dr*mt; bd=dr; bR=r; bs=o.w; } }
  if(bi>-.5){ vec3 nl=nrm(bp,bi),N2=bR*nl,rf=reflect(rd,N2); float fr=pow(1.-max(dot(-rd,N2),0.),4.),r=length(bp.xy); vec3 alb=vec3(1.,.7,.28),c; float gloss=1.;
    if(bi<.5){ vec3 r1=refract(rd,N2,.45),r2=reflect(r1,-N2.zxy); float sp=pow(max(0.,.5+.5*sin(dot(r1,vec3(13.,9.,11.))+dot(r2,vec3(7.,15.,5.))+T*.8)),5.);   // living gem
      float fc=.5+.5*dot(N2,normalize(vec3(-.5,-.6,.6))); c=mix(vec3(.0,.05,.22),vec3(.02,.42,.8),fc*fc)+vec3(.15,.7,1.)*sp*1.1+vec3(.5,.85,1.)*env(r2)*.1+env(rf)*(.1+.6*fr); }
    else { if(bi>1.5&&bi<2.5&&abs(bp.y)<.73&&length(bp.xz)<.36){ float sand=bp.y<0.?step(bp.y,-.36):step(bp.y,.3); alb=mix(vec3(.3,.38,.42),vec3(1.,.72,.34),sand); gloss=.25+fr*1.4; }       // glass + sand
      else if(bi>2.5&&bi<3.5){ vec3 q=crn(bp); if(length(q-vec3(.62,-.22,0.))<.112){ alb=sin(atan(bp.z,bp.x)*4.+.8)>0.?vec3(.95,.04,.08):vec3(.04,.7,.3); gloss=.5; } } // rubies + emeralds
      else if(bi>3.5&&bi<4.5){ alb=abs(bp.y)<.44?vec3(.5,.47,.45):vec3(.72,.4,.2); }
      float df=max(dot(N2,normalize(vec3(.4,-.8,.6))),0.)*.6+max(N2.y,0.)*(.4+.8*L)+.14; c=alb*(env(rf)*gloss*(.8+.2*ns(bp*9.))+df*(1.-gloss*.65))+env(rf)*fr*.3; }
    c=1.-exp(-c*1.15); col=c*bc; al=bc; }
  // the coin fountain: each coin is one flattened ball, solved exactly (no marching), so 16 of them cost almost nothing
  int ci=-1; vec3 cn; float cr=0.; for(int i=0;i<16;i++){ vec4 o=C[i]; if(o.w<.003) continue; vec3 oc=ro-o.xyz,d=D[i]; float dn=dot(rd,d),on=dot(oc,d),a2=1.+40.*dn*dn,b2=dot(oc,rd)+40.*on*dn,q=b2*b2-a2*(dot(oc,oc)+40.*on*on-o.w*o.w);
    if(q<0.) continue; float t=(-b2-sqrt(q))/a2; if(t<0.||t>best) continue; best=t; ci=i; vec3 p=oc+rd*t; cr=length(p)/o.w; cn=normalize(mix(normalize(p+40.*dot(p,d)*d),d*sign(dot(p,d)),step(cr,.8)*.8)); }
  if(ci>=0){ vec3 rf=reflect(rd,cn); float edge=1.-.45*smoothstep(.07,.0,abs(cr-.76)); vec3 c=vec3(1.,.68,.24)*(env(rf)*1.1+max(dot(cn,normalize(vec3(.4,-.8,.6))),0.)*.5+.2+max(cn.y,0.)*L*.6)*edge; col=1.-exp(-c*1.2); al=1.; }
  // light shafts out of the pit
  float n0; vec3 a=(vec3(-.75,-1.15,-.6)-ro)*iv,b=(vec3(.75,TOP+.12,.6)-ro)*iv,l=min(a,b),g=max(a,b); n0=max(max(l.x,l.y),l.z); float n1=min(min(min(g.x,g.y),g.z),best); vec3 gl0=vec3(0.);
  if(n1>n0&&L>.01){ float ds=(n1-n0)/14.,t=n0+ds*fract(sin(dot(gl_FragCoord.xy+J,vec2(12.9898,78.233)))*43758.5453);
    for(int i=0;i<14;i++){ vec3 p=ro+rd*t; float y=TOP+.12-p.y; vec2 q=p.xz/vec2(.4,.22)/(1.+y*.85); float in0=smoothstep(1.15,.35,length(q)); float ray=ns(vec3(q*4.2,T*.35))*ns(vec3(q*9.+4.,T*.5)); gl0+=vec3(1.,.62,.22)*in0*(.16+11.*ray*ray)*exp(-y*2.5)*ds; t+=ds; } }
  col+=(1.-exp(-gl0*1.9*L))*(1.-al*.4);
  for(int i=0;i<20;i++){ vec4 k=K[i]; if(k.w<=0.) continue; vec3 s=k.xyz-ro; float st=dot(s,rd); vec3 m=s-rd*st; float d2=dot(m,m); if(d2>.006||st>best) continue;
    float z=.0052; col+=mix(vec3(1.,.8,.4),vec3(.6,.9,1.),step(.8,fract(float(i)*.37)))*(exp(-d2/(z*z))+.14*exp(-d2/(z*z*16.)))*1.9*k.w; }
  if(O[0].w>.004){ vec3 s=O[0].xyz-ro; float st=dot(s,rd); vec3 m=s-rd*st; if(st<best+.2) col+=vec3(.12,.5,.8)*exp(-dot(m,m)/(O[0].w*O[0].w)*.8)*.34*(1.-.75*al); } // the gem lights the air
  col*=smoothstep(1.,.86,length(v)); al*=smoothstep(1.,.86,length(v)); col=min(col,1.); gl_FragColor=vec4(col,max(al,max(max(col.r,col.g),col.b))); }`;

// where each thing floats: orbit angle, radius, height above the chest centre, size; 0 = the gem in the middle
const SPOT = [[0, 0, .68, .15], [.3, .43, .5, .17], [1.75, .4, .62, .15], [2.95, .44, .5, .185], [4.2, .42, .56, .16], [5.3, .46, .36, .085], [1.05, .5, .34, .08], [2.4, .3, .86, .075], [5.0, .3, .84, .08]];
const back = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
document.querySelectorAll<HTMLElement>('[data-magic]').forEach((host) => {
  const full = host.dataset.magic === 'full', lid = host.querySelector<HTMLElement>('.c3-l'); if (!lid) return;
  const O = new Float32Array(36), R = new Float32Array(81), K = new Float32Array(80), C = new Float32Array(64), D = new Float32Array(48); let u = 0;
  volume(host, full, FS, ['L', 'A', 'O', 'R', 'K', 'C', 'D'], ({ gl, U, T, dt, calm }) => {
    const m = new DOMMatrix(getComputedStyle(lid).transform), ang = Math.atan2(m.m23, m.m22), a = ang < -.5 ? ang + 2 * Math.PI : ang, open = Math.min(1, Math.max(0, a / 1.9));
    u = calm ? (open > .5 ? 9 : 0) : open > .55 ? Math.min(9, u + dt) : Math.max(0, Math.min(u, 2.4) - dt * 4.5);
    host.style.setProperty('--glow', open.toFixed(2));
    if (open < .012 && u <= 0) return false;
    for (let i = 0; i < 9; i++) {
      const [sa, r, h, size] = SPOT[i], x = Math.min(1, Math.max(0, (u - i * .16) / 1.15)), e = x > 0 ? back(x) : 0, w = sa + T * .32 + (1 - e) * 2.6; // spiral up out of the pit
      O.set([Math.cos(w) * r * e, -(-.02 + (h + .02) * e + .022 * Math.sin(T * 1.4 + i * 2)), Math.sin(w) * r * .8 * e, size * Math.min(1, x * 2.2)], i * 4);
      const q = new DOMMatrix().rotateAxisAngle(i && i !== 3 ? .25 : 0, 1, i && i !== 3 ? .2 * Math.sin(i * 3) : 0, T * (i > 4 ? 110 : i ? 42 : 30) + i * 70 + (1 - e) * 400).rotate(i ? 14 * Math.sin(T * .9 + i) + 180 : 180, 0, i === 3 ? 8 : i && i < 5 ? 18 : 0);
      R.set([q.m11, q.m12, q.m13, q.m21, q.m22, q.m23, q.m31, q.m32, q.m33], i * 9);
    }
    for (let i = 0; i < 16; i++) { // gold coins shoot up and fall: some back into the pit, some over the edge
      let ph = T * (.3 + .1 * hash(i + 31)) + i / 16; const id = Math.floor(ph); ph -= id; const q = i * 13 + id * 7, w = hash(q) * 6.283, far = hash(q + 1) > .4, r = ph * (far ? .62 + .12 * hash(q + 2) : .2);
      const top = .62 + .35 * hash(q + 3), y = -(4 * top * ph * (1 - ph)) + (far ? .42 * ph * ph : 0), s = T * (5 + 4 * hash(q + 4)) + q, n = hash(q + 5) * 6.283;
      C.set([Math.cos(w) * r, y, Math.sin(w) * r, .05 * Math.min(1, u * .7) * Math.min(1, ph * 12) * Math.min(1, (1 - ph) * 9)], i * 4);
      D.set([Math.cos(n) * Math.sin(s), Math.cos(s), Math.sin(n) * Math.sin(s)], i * 3); }
    for (let i = 0; i < 20; i++) { // stardust spirals up and twinkles
      let ph = T * (.16 + .2 * hash(i + 5)) + hash(i); const id = Math.floor(ph); ph -= id; const q = i * 17 + id * 5, w = hash(q) * 6.283 + ph * 4, r = .12 + .5 * ph * hash(q + 2);
      K.set([Math.cos(w) * r, .02 - ph * (1 + .15 * hash(q + 3)), Math.sin(w) * r * .8, Math.min(1, u) * Math.min(1, ph * 8) * (1 - ph) * (.55 + .45 * Math.sin(T * 7 + q))], i * 4); }
    gl.uniform1f(U.L, Math.min(1, open * 1.5) * (.9 + .1 * Math.sin(T * 3))); gl.uniform1f(U.A, a); gl.uniform4fv(U.O, O); gl.uniformMatrix3fv(U.R, false, R); gl.uniform4fv(U.K, K); gl.uniform4fv(U.C, C); gl.uniform3fv(U.D, D);
  });
});
