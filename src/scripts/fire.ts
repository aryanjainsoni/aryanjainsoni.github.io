// REAL 3D FIRE for the Sādhana kund (Kund3D.astro). No video, no sprites: a WebGL shader ray-marches a turbulent flame volume
// standing in the pit. Each frame it reads the kund's live CSS rotation, so the flame turns, leans and hides behind the walls
// with it from any angle. Also: 3D sparks, a soft halo, a little smoke, and --fl (flicker light) on the kund.
// Markup: <el data-fire> holds the rotating element(s) [data-fire-rot] and <canvas data-fire-c> as a NON-rotating sibling.
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 v; uniform sampler2D N; uniform float T,PW,S,Z,F; uniform vec3 E; uniform mat3 M; uniform vec2 J; uniform vec4 K[12];
const float TOP=-.357, EMB=-.227;                       // kund units: 1 = its width, y down, centre = 0
float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec2 u=i.xy+vec2(37.,17.)*i.z+f.xy; vec2 g=texture2D(N,(u+.5)/256.).yx; return mix(g.x,g.y,f.z); }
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

export function fire(host: HTMLElement, full = false) {
  const cv = host.querySelector<HTMLCanvasElement>('[data-fire-c]'), rots = [...host.querySelectorAll<HTMLElement>('[data-fire-rot]')];
  const gl = cv?.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!cv || !gl || !rots.length) return;
  const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn('fire', gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  // 256² noise; green = red shifted by (37,17), so one lookup gives two z-slices of 3D noise
  const R = new Uint8Array(65536).map(() => Math.random() * 256), px = new Uint8Array(262144);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4; px[i] = R[y * 256 + x]; px[i + 1] = R[((y - 17) & 255) * 256 + ((x - 37) & 255)]; px[i + 3] = 255; }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
  for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
  const U = Object.fromEntries(['T', 'PW', 'S', 'Z', 'E', 'M', 'J', 'K', 'F'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  const K = new Float32Array(48), hash = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const sparks = () => { // ride the hot air up, curl, cool and die (x, y, z, age 0..1 in kund units)
    for (let i = 0; i < 12; i++) { let ph = T * (.32 + .4 * hash(i + 3)) + hash(i); const id = Math.floor(ph); ph -= id; const q = i * 13 + id * 7, a = hash(q) * 6.283 + ph * 3 * (hash(q + 1) - .5), r = .07 + .26 * ph * hash(q + 2);
      K.set([Math.cos(a) * r + .03 * Math.sin(T * 6 + q), -.277 - ph * (.7 + .6 * hash(q + 4)), Math.sin(a) * r, hash(q + 9) > pw * .95 ? 1 : ph], i * 4); }
  };
  let q = 1.7, slow = 0; // canvas pixels per CSS pixel; drops by itself on a slow GPU
  let pw = full ? 1 : .5, seen = false, raf = 0, last = 0, T = Math.random() * 50;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const draw = (now: number) => {
    const cs = getComputedStyle(host), W = parseFloat(cs.getPropertyValue('--W')), persp = parseFloat(cs.getPropertyValue('--persp')) || 900;
    const tf = new DOMMatrix(cs.transform === 'none' ? '' : cs.transform), s = tf.a || 1, big = full || s > .3;
    const calm = still.matches || document.documentElement.classList.contains('calm');
    if (!calm) raf = requestAnimationFrame(draw);
    const dt = now - last; if (!calm && dt < (big && !full ? 15 : 31)) return; last = now;
    if (big) { slow += dt > 55 ? 1 : slow > 0 ? -.5 : 0; if (slow > 30 && q > 1.1) { q -= .2; slow = 0; } }
    T += Math.min(dt, 60) / 1000;
    pw += ((big ? 1 : .62) - pw) * Math.min(1, dt / 260);
    const box = cv.offsetWidth, n = Math.round(box * (big && !full ? 1 : s) * Math.min(devicePixelRatio || 1, s < .3 ? 2 : q));
    if (Math.abs(cv.width - n) > 2 && (big || s < .25)) { cv.width = cv.height = Math.max(48, n); gl.viewport(0, 0, cv.width, cv.height); }
    const m = new DOMMatrix(); for (const r of rots) { const c = getComputedStyle(r).transform; if (c !== 'none') m.multiplySelf(new DOMMatrix(c)); } m.invertSelf();
    const z = parseFloat(cs.getPropertyValue('--fz')) || 0, oy = parseFloat(cs.getPropertyValue('--oy')) || 0;
    gl.uniform1f(U.T, T % 400); gl.uniform1f(U.PW, pw); gl.uniform1f(U.S, box / 2 / W); gl.uniform1f(U.Z, z / W);
    gl.uniform3f(U.E, -tf.e / s / W, -(tf.f + oy) / s / W, persp / W); gl.uniform2f(U.J, (T * 61) % 97, (T * 37) % 89);
    gl.uniformMatrix3fv(U.M, false, [m.m11, m.m12, m.m13, m.m21, m.m22, m.m23, m.m31, m.m32, m.m33]);
    sparks(); gl.uniform4fv(U.K, K); gl.uniform1f(U.F, .5 + .3 * Math.sin(T * 9.1) * Math.sin(T * 5.3) + .2 * Math.sin(T * 17.7));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    host.style.setProperty('--fl', (pw * (.55 + .25 * Math.sin(T * 9.1) * Math.sin(T * 5.3) + .2 * Math.sin(T * 17.7 + Math.sin(T * 3.1) * 2))).toFixed(2));
  };
  new IntersectionObserver((es) => { const v = es[es.length - 1].isIntersecting; if (v === seen) return; seen = v; cancelAnimationFrame(raf); if (v) { last = performance.now() - 33; raf = requestAnimationFrame(draw); } }).observe(cv);
}
document.querySelectorAll<HTMLElement>('[data-fire]').forEach((h) => fire(h, h.dataset.fire === 'full'));
