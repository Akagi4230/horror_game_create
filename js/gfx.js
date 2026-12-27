// 畫面後製：環境遮蔽、體積光、地面倒影、泛光、調色、抗鋸齒
'use strict';
const GLSL_NOISE = `
float vh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}
float puddle(vec2 p,float w){float n=vn(p*.55)*.58+vn(p*1.35+7.)*.3+vn(p*4.3)*.12,t=mix(.8,.42,w);return smoothstep(t,t+.07,n);}`;
// 每一區地面的濕度：積水與倒影都看這個值
const WET = [0, .55, .6, .3, .5, .8, .58, .55];

const Gfx = {
  ok: false, level: 2, wet: .4, tint: [1, 1, 1], lift: [0, 0, 0], names: [['低', 'Low'], ['中', 'Medium'], ['高', 'High']],
  init(R) {
    this.R = R; const c = R.capabilities; if (!c.isWebGL2) return; if (!R.extensions.get('EXT_color_buffer_float') && !R.extensions.get('EXT_color_buffer_half_float')) return; R.extensions.get('OES_texture_float_linear');
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.S = new THREE.Scene(); this.S.add(this.quad); this.size = new THREE.Vector2(); this.env();
    const V = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, u, d) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 vU;\n' + f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), defines: d || {}, depthTest: false, depthWrite: false, toneMapped: false });
    const m4 = () => new THREE.Matrix4(), v2 = () => new THREE.Vector2(), POS = 'uniform sampler2D tD;uniform mat4 uPI;uniform mat4 uP;uniform vec2 uR;vec3 vp(vec2 u){u=(floor(u*uR+.02)+.5)/uR;vec4 p=uPI*vec4(vec3(u,texture2D(tD,u).x)*2.-1.,1.);return p.xyz/p.w;}\nvec3 nrm(vec2 u,vec3 p){vec2 e=1./uR;vec3 a=vp(u+vec2(e.x,0.))-p,b=p-vp(u-vec2(e.x,0.)),c=vp(u+vec2(0.,e.y))-p,d=p-vp(u-vec2(0.,e.y));return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));}\nfloat ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
    const base = () => ({ tD: null, uPI: m4(), uP: m4(), uR: v2() });
    // R：環境遮蔽　G：手電筒光束（查陰影圖，門框與欄杆會切出光影）
    this.mAO = M(POS + `#include <packing>
uniform sampler2D tS;uniform mat4 uSM,uW;uniform vec3 uTP,uTD;uniform float uVol,uT,uCos,uPen;${GLSL_NOISE}
void main(){float raw=texture2D(tD,vU).x;vec3 p=vp(vU);float j=ign(gl_FragCoord.xy),ao=0.;
if(raw<1.&&-p.z<26.){vec3 n=nrm(vU,p);float r=.62,ps=min(.24,r*uP[1][1]*.5/max(.25,-p.z));for(int i=0;i<SM;i++){float a=(float(i)+j)*2.39996,l=(float(i)+.5+j*.5)/float(SM);vec2 o=vec2(cos(a),sin(a))*l*ps;o.x*=uR.y/uR.x;vec3 v=vp(vU+o)-p;float d=dot(v,v);ao+=max(0.,dot(v,n)-.015-.004*-p.z-.21*sqrt(d))*1.2/(d+.02)*max(0.,1.-d/(r*r));}ao=1.-clamp(ao*1.5/float(SM),0.,.92);}else ao=1.;
float vol=0.;if(uVol>0.){float L=min(length(p),13.);vec3 dir=normalize(p),o=uW[3].xyz,wd=mat3(uW)*dir;float st=L/float(VM);for(int i=0;i<VM;i++){float s=(float(i)+j)*st;vec3 w=o+wd*s,q=w-uTP;float l=length(q),c=dot(q/max(l,.001),uTD),k=smoothstep(uCos,uPen,c);if(k<=0.)continue;vec4 sc=uSM*vec4(w,1.);sc.xyz/=sc.w;float lit=1.;if(sc.x>0.&&sc.x<1.&&sc.y>0.&&sc.y<1.)lit=step(sc.z-.0015,unpackRGBAToDepth(texture2D(tS,sc.xy)));float f=.55+.9*vn(w.xz*1.3+vec2(uT*.16,w.y*1.7-uT*.07));vol+=lit*k*f*st/(1.+l*l*.16);}}
gl_FragColor=vec4(ao,vol*uVol,-p.z,1.);}`, Object.assign(base(), { tS: null, uSM: m4(), uW: m4(), uTP: new THREE.Vector3(), uTD: new THREE.Vector3(), uVol: 0, uT: 0, uCos: .8, uPen: .9 }), { SM: 14, VM: 16 });
    this.mBlur = M(`uniform sampler2D tA;uniform vec2 uE;void main(){vec4 c=texture2D(tA,vU);vec2 s=vec2(0.);float w=0.;for(int i=-2;i<=2;i++)for(int k=-2;k<=2;k++){vec4 q=texture2D(tA,vU+vec2(float(i),float(k))*uE);float g=exp(-abs(q.z-c.z)*6./(1.+c.z*.25));s+=q.xy*g;w+=g;}gl_FragColor=vec4(s/w,c.z,1.);}`, { tA: null, uE: v2() });
    // 地面倒影：只算朝上的地面，積水處最清楚
    this.mSSR = M(POS + `uniform sampler2D tC;uniform mat4 uW;uniform float uWet;${GLSL_NOISE}
void main(){gl_FragColor=vec4(0.);float raw=texture2D(tD,vU).x;if(raw>=1.)return;vec3 p=vp(vU);if(-p.z>22.)return;vec3 n=nrm(vU,p),wn=mat3(uW)*n,w=(uW*vec4(p,1.)).xyz;if(wn.y<.85||w.y>.6)return;
float pd=w.y>.2?1.:puddle(w.xz,uWet),g=mix(.3,1.,pd);vec3 up=normalize(vec3(uW[0].y,uW[1].y,uW[2].y));vec2 b=(vec2(vn(w.xz*9.),vn(w.zx*9.+5.))-.5)*mix(.14,.012,pd);up=normalize(up+vec3(b.x,0.,b.y));vec3 v=normalize(p),r=reflect(v,up);float f=.1+.9*pow(1.-max(0.,dot(-v,up)),3.);
float s=.06+.1*ign(gl_FragCoord.xy),l=s;for(int i=0;i<RM;i++){vec3 q=p+r*l;vec4 c=uP*vec4(q,1.);vec2 u=c.xy/c.w*.5+.5;if(q.z>-.05||u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float d=vp(u).z-q.z;if(d>0.&&d<.12+s*1.6){vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);float k=e.x*e.y*f*g*smoothstep(22.,12.,-p.z);gl_FragColor=vec4(min(texture2D(tC,u).rgb,vec3(6.))*k,k);break;}s*=GR;l+=s;}}`, Object.assign(base(), { tC: null, uW: m4(), uWet: .4 }), { RM: 30, GR: '1.13' });
    this.mDown = M(`uniform sampler2D tA;uniform vec2 uE;uniform float uK;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.);vec3 q=min(texture2D(tA,vU+o*uE).rgb,vec3(12.));if(uK>0.){float l=max(q.r,max(q.g,q.b));q*=max(0.,l-uK)/(l+.001);q/=1.+l*.25;}c+=q;}gl_FragColor=vec4(c*.25,1.);}`, { tA: null, uE: v2(), uK: 0 });
    this.mUp = M(`uniform sampler2D tA,tB;uniform vec2 uE;void main(){vec3 c=texture2D(tA,vU).rgb*4.;for(int i=0;i<4;i++){vec2 a=i<2?vec2(i==0?1.:-1.,0.):vec2(0.,i==2?1.:-1.),b=vec2(i<2?1.:-1.,mod(float(i),2.)<.5?1.:-1.);c+=texture2D(tA,vU+a*uE).rgb*2.+texture2D(tA,vU+b*uE).rgb;}gl_FragColor=vec4(texture2D(tB,vU).rgb+c/16.*.85,1.);}`, { tA: null, tB: null, uE: v2() });
    this.mOut = M(`uniform sampler2D tC,tA,tR,tB;uniform vec2 uR;uniform float uX,uAO,uSR,uT,uBl,uGr;uniform vec3 uTint,uLift,uBeam;uniform float uSat,uVig,uCon;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 d=vU-.5;float r2=dot(d,d);vec2 ca=d*r2*.006;vec3 c=vec3(texture2D(tC,vU+ca).r,texture2D(tC,vU).g,texture2D(tC,vU-ca).b);
vec4 a=uAO>0.?texture2D(tA,vU):vec4(1.,0.,0.,1.);c*=mix(vec3(1.),mix(vec3(a.x*a.x*.9,a.x*a.x*.93,a.x*a.x),vec3(1.),a.x),uAO);
if(uSR>0.){vec2 e=1.6/uR;vec4 s=texture2D(tR,vU)*.28;for(int i=1;i<4;i++){float o=float(i);s+=(texture2D(tR,vU+vec2(0.,o*2.)*e)+texture2D(tR,vU-vec2(0.,o*2.)*e))*(.16-o*.02);}c=c*(1.-clamp(s.a,0.,1.)*.6)+s.rgb*uSR;}
c+=uBeam*a.y;c+=texture2D(tB,vU).rgb*uBl;
c=aces(c*uX/.6);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);c=mix(c,c*c*(3.-2.*c),uCon);c=c*uTint+uLift*(1.-l)*(1.-l);c*=1.-r2*uVig;c+=(h(gl_FragCoord.xy+fract(uT)*917.)-.5)*uGr*(1.-l*.6);gl_FragColor=vec4(clamp(c,0.,1.),dot(c,vec3(.3,.59,.11)));}`,
      { tC: null, tA: null, tR: null, tB: null, uR: v2(), uX: 1, uAO: 1, uSR: 1, uT: 0, uBl: .5, uGr: .026, uSat: .94, uVig: .62, uCon: 0, uTint: new THREE.Vector3(1, 1, 1), uLift: new THREE.Vector3(), uBeam: new THREE.Vector3() });
    // 景深（只有動畫用）：依深度算散景圈，前景可以糊過後景，後景不會糊到清楚的人身上
    this.mDof = M(`uniform sampler2D tC,tD;uniform mat4 uPI;uniform vec2 uR;uniform float uF,uA,uM;
float dz(vec2 u){vec4 p=uPI*vec4(0.,0.,texture2D(tD,u).x*2.-1.,1.);return -p.z/p.w;}float cc(float z){return clamp((1./uF-1./z)*uA,-uM,uM);}
void main(){float z=dz(vU),c0=cc(z),a0=abs(c0);vec3 s=texture2D(tC,vU).rgb;float w=1.,an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;for(int i=1;i<DN;i++){float r=sqrt(float(i)/float(DN))*uM,a=float(i)*2.39996+an;vec2 u=vU+vec2(cos(a)*uR.y/uR.x,sin(a))*r;float q=dz(u),c=cc(q),k=abs(c);if(q>z)k=min(k,a0);float g=smoothstep(r-.0022,r+.0012,k);s+=min(texture2D(tC,u).rgb,vec3(9.))*g;w+=g;}gl_FragColor=vec4(s/w,1.);}`, { tC: null, tD: null, uPI: m4(), uR: v2(), uF: 2, uA: .01, uM: .02 }, { DN: 44 });
    this.mAA = M(`uniform sampler2D tC;uniform vec2 uE;void main(){vec4 m=texture2D(tC,vU);float a=texture2D(tC,vU+vec2(-1.,-1.)*uE).a,b=texture2D(tC,vU+vec2(1.,-1.)*uE).a,c=texture2D(tC,vU+vec2(-1.,1.)*uE).a,d=texture2D(tC,vU+vec2(1.,1.)*uE).a,lo=min(m.a,min(min(a,b),min(c,d))),hi=max(m.a,max(max(a,b),max(c,d)));vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float q=max((a+b+c+d)*.03125,.0078);v=clamp(v/(min(abs(v.x),abs(v.y))+q),-8.,8.)*uE;vec3 x=.5*(texture2D(tC,vU+v*(1./3.-.5)).rgb+texture2D(tC,vU+v*(2./3.-.5)).rgb),y=x*.5+.25*(texture2D(tC,vU-v*.5).rgb+texture2D(tC,vU+v*.5).rgb);float l=dot(y,vec3(.3,.59,.11));vec3 o=l<lo||l>hi?x:y;gl_FragColor=vec4(o,1.);}`, { tC: null, uE: v2() });
    this.ok = true;
  },
  // 給材質用的環境反射：一條有燈管的暗走廊
  env() {
    const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, side) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c), side: side || 0 })); m.position.set(x, y, z); s.add(m); };
    box(7, 4, 24, 0, .4, 0, .05, 1); for (const z of [-8, -3, 2, 7]) box(.9, .05, 2, .4, 2.3, z, 9); box(.05, 1.6, 1, 3.4, .3, -5, .7); box(7, .05, 24, 0, -1.55, 0, .1); const g = new THREE.PMREMGenerator(this.R); this.envTex = g.fromScene(s, .02, .1, 60).texture; this.envTex.keep = true; g.dispose(); s.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  },
  setLevel(l) { this.level = l; if (typeof Kit !== 'undefined') Kit.setLevel(l); if (!this.ok) return; const D = (m, d) => { Object.assign(m.defines, d); m.needsUpdate = true; }; D(this.mAO, l > 1 ? { SM: 14, VM: 16 } : { SM: 7, VM: 8 }); D(this.mSSR, l > 1 ? { RM: 30, GR: '1.13' } : { RM: 16, GR: '1.28' }); this.w = 0; },
  alloc(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; for (const t of this.all || []) t.dispose(); this.all = []; const T = (a, b, type, o) => { const t = new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), Object.assign({ type, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }, o)); this.all.push(t); return t; }, HF = THREE.HalfFloatType;
    this.tC = T(w, h, HF, { depthBuffer: true }); this.tC.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.tC.depthTexture.minFilter = this.tC.depthTexture.magFilter = THREE.NearestFilter; const q = this.level > 1 ? 2 : 2.5; if (this.level) { this.tA = T(w / q, h / q, HF); this.tA2 = T(w / q, h / q, HF); this.tR = T(w / q, h / q, HF); } this.dn = []; this.up = []; for (let i = 0; i < 5; i++) { this.dn.push(T(w >> (i + 1), h >> (i + 1), HF)); this.up.push(T(w >> (i + 1), h >> (i + 1), HF)); } this.tL = T(w, h, THREE.UnsignedByteType); this.tF = null; this.mk = T;
  },
  pass(m, to) { this.quad.material = m; this.R.setRenderTarget(to); this.R.render(this.S, this.cam); },
  // t：手電筒；o：{ x 曝光, time }
  render(scene, cam, t, o = {}) {
    const R = this.R; if (!this.ok) { R.render(scene, cam); return; } R.getDrawingBufferSize(this.size); const w = this.size.x, h = this.size.y; if (w < 2 || h < 2) return; this.alloc(w, h);
    const x = R.toneMappingExposure; R.setRenderTarget(this.tC); R.clear(); R.render(scene, cam); const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; const D = this.tC.depthTexture, U = m => { const u = m.uniforms; u.tD.value = D; u.uPI.value.copy(cam.projectionMatrixInverse); u.uP.value.copy(cam.projectionMatrix); u.uR.value.set(w, h); u.uW.value.copy(cam.matrixWorld); return u; }; const time = o.time || 0;
    if (this.level) {
      const u = U(this.mAO), on = t && t.visible && t.intensity > .02 && t.shadow.map; u.uVol.value = on ? 1 : 0; u.uT.value = time; if (on) { u.tS.value = t.shadow.map.texture; u.uSM.value.copy(t.shadow.matrix); u.uTP.value.setFromMatrixPosition(t.matrixWorld); u.uTD.value.setFromMatrixPosition(t.target.matrixWorld).sub(u.uTP.value).normalize(); u.uCos.value = Math.cos(t.angle); u.uPen.value = Math.cos(t.angle * (1 - t.penumbra)); }
      this.pass(this.mAO, this.tA); this.mBlur.uniforms.tA.value = this.tA.texture; this.mBlur.uniforms.uE.value.set(1 / this.tA.width, 1 / this.tA.height); this.pass(this.mBlur, this.tA2); const v = U(this.mSSR); v.tC.value = this.tC.texture; v.uWet.value = o.wet == null ? this.wet : o.wet; this.pass(this.mSSR, this.tR);
    }
    let base = this.tC; if (o.dof && o.dof.a > 0) { if (!this.tF) this.tF = this.mk(w, h, THREE.HalfFloatType); const u = this.mDof.uniforms, n = this.level > 1 ? 44 : this.level ? 24 : 14; if (this.mDof.defines.DN !== n) { this.mDof.defines.DN = n; this.mDof.needsUpdate = true; } u.tC.value = this.tC.texture; u.tD.value = D; u.uPI.value.copy(cam.projectionMatrixInverse); u.uR.value.set(w, h); u.uF.value = o.dof.f; u.uA.value = o.dof.a; u.uM.value = o.dof.m || .022; this.pass(this.mDof, this.tF); base = this.tF; }
    let src = base; this.dn.forEach((q, i) => { const u = this.mDown.uniforms; u.tA.value = src.texture; u.uE.value.set(.5 / q.width, .5 / q.height); u.uK.value = i ? 0 : .55; this.pass(this.mDown, q); src = q; });
    for (let i = 3; i >= 0; i--) { const u = this.mUp.uniforms, a = i === 3 ? this.dn[4] : this.up[i + 1]; u.tA.value = a.texture; u.tB.value = this.dn[i].texture; u.uE.value.set(1 / a.width, 1 / a.height); this.pass(this.mUp, this.up[i]); }
    const u = this.mOut.uniforms; u.tC.value = base.texture; u.uSat.value = o.sat == null ? .94 : o.sat; u.uVig.value = o.vig == null ? .62 : o.vig; u.uCon.value = o.con || 0; if (this.level) { u.tA.value = this.tA2.texture; u.tR.value = this.tR.texture; } u.tB.value = this.up[0].texture; u.uR.value.set(w, h); u.uX.value = x; u.uAO.value = this.level ? 1 : 0; u.uSR.value = this.level ? 1 : 0; u.uT.value = time; u.uBl.value = o.bloom == null ? .22 : o.bloom; u.uTint.value.set(...(o.tint || [1, 1, 1])); u.uLift.value.set(...(o.lift || [0, 0, 0])); if (t) u.uBeam.value.set(t.color.r, t.color.g, t.color.b).multiplyScalar(t.intensity * (o.beam || .0045)); else u.uBeam.value.set(0, 0, 0);
    this.pass(this.mOut, this.tL); this.mAA.uniforms.tC.value = this.tL.texture; this.mAA.uniforms.uE.value.set(1 / w, 1 / h); this.pass(this.mAA, null); R.shadowMap.autoUpdate = au;
  },
  // 光束裡的灰塵
  dust(scene) {
    const n = 420, p = new Float32Array(n * 3), r = makeRng(3); for (let i = 0; i < n * 3; i++) p[i] = r(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    const m = this.dustM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Vector3() }, uTP: { value: new THREE.Vector3() }, uTD: { value: new THREE.Vector3() }, uT: { value: 0 }, uI: { value: 0 }, uH: { value: 600 } }, vertexShader: `uniform vec3 uC,uTP,uTD;uniform float uT,uI,uH;varying float vA;void main(){vec3 s=vec3(7.,3.,7.),q=position*s+vec3(sin(uT*.21+position.y*40.)*.3+uT*.03,-uT*(.02+position.x*.03),cos(uT*.17+position.x*40.)*.3);vec3 w=mod(q-uC+s*.5,s)+uC-s*.5;vec3 d=w-uTP;float l=length(d);vA=uI*smoothstep(.86,.95,dot(d/l,uTD))*smoothstep(.25,.8,l)*smoothstep(4.2,1.5,l)/(1.+l*l*.35);vec4 e=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*e;gl_PointSize=clamp(uH*.0042*(.5+position.z)/-e.z,1.,7.);}`, fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.94,.82)*vA*smoothstep(.5,.1,d),1.);}' });
    const q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = 5; scene.add(q); return q;
  },
  dustStep(t, cam, time) { const u = this.dustM.uniforms; u.uC.value.copy(cam.position); u.uTP.value.copy(t.position); u.uTD.value.copy(t.target.position).sub(t.position).normalize(); u.uT.value = time; u.uI.value = t.visible ? t.intensity * .5 : 0; u.uH.value = this.h || 600; }
};
