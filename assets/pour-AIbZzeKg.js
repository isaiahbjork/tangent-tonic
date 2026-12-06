import{S as bt,V as dt,D as zt,C as Le,a as h,T as It,d as Lt,M as At,e as Qe,P as Ct,f as Wt,c as Et,b as vt,G as yt,l as Ie,g as _t,I as jt,h as Yt,O as qt,B as Bt,i as De,j as X,k as _}from"./can-Cx376J53.js";import{F as Dt,y as Kt,z as Ke,v as Gt,k as Xt}from"./components-m2yViPwn.js";const Tt=`
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// a soft studio: two window strips and a bright ceiling, sampled by a reflected ray (view space)
vec3 studio(vec3 r){
  float sky = smoothstep(-0.1, 0.9, r.y);
  float win = smoothstep(0.82, 0.97, 1.0 - abs(r.x - 0.45)) * smoothstep(-0.2, 0.4, r.y);
  float win2 = smoothstep(0.9, 0.99, 1.0 - abs(r.x + 0.6)) * smoothstep(0.0, 0.5, r.y) * 0.6;
  return vec3(0.16) + vec3(0.55) * sky + vec3(1.0) * (win + win2);
}
`,Pt=new h(4,6,6).normalize();function et(o){const t=o.liquid||Dt.find(l=>l.handle===o.handle)?.liquid||{thin:"#ffffff",deep:o.base,foam:"#ffffff"};return{thin:new Le(t.thin),deep:new Le(t.deep),foam:new Le(t.foam)}}function gt(o,{drop:t=!1}={}){const l=et(o);return new bt({defines:t?{DROP:""}:{},transparent:!0,depthWrite:!1,side:zt,uniforms:{uThin:{value:l.thin},uDeep:{value:l.deep},uTime:{value:0},uKey:{value:Pt},uOpacity:{value:1}},vertexShader:`
      attribute vec2 aUV;
      varying vec3 vN; varying vec3 vV; varying vec2 vUV;
      void main(){
        vec4 p = vec4(position, 1.0);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 mv = modelViewMatrix * p;
        vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz);
        #ifdef DROP
          vUV = vec2(0.0);
        #else
          vUV = aUV;
        #endif
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      uniform vec3 uThin; uniform vec3 uDeep; uniform float uTime; uniform vec3 uKey; uniform float uOpacity;
      varying vec3 vN; varying vec3 vV; varying vec2 vUV;
      ${Tt}
      void main(){
        vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vV);
        float ndv = abs(dot(N, V));
        // thin in the middle (you see the page through it), deep and saturated at the edges
        vec3 col = mix(uDeep, uThin, pow(ndv, 1.5));
        // a dark tonic (cherry cola) keeps a darker, denser core; the pale ones let the page through
        float lum = dot(uThin, vec3(0.3, 0.59, 0.11));
        float alpha = mix(0.95, mix(0.6, 0.26, smoothstep(0.1, 0.6, lum)), ndv);
        col *= mix(0.72, 1.0, smoothstep(0.05, 0.3, ndv)); // a darker rim line
        vec3 H = normalize(uKey + V);
        float nh = max(dot(N, H), 0.0);
        #ifdef DROP
          float flow = 1.0;
        #else
          // highlights travel down at fall speed; carbonation specks ride along
          float flow = 0.6 + 0.4 * vnoise(vec2(vUV.x * 18.0 - uTime * 7.0, vUV.y * 9.4));
          vec2 fc = vec2(vUV.x * 90.0 - uTime * 9.0, vUV.y * 16.0);
          float fizz = step(0.975, hash(floor(fc))) * (1.0 - smoothstep(0.18, 0.32, length(fract(fc) - 0.5)));
          col += fizz * 0.7 * smoothstep(0.2, 0.6, ndv); alpha = max(alpha, fizz * 0.8);
        #endif
        float spec = pow(nh, 90.0) * 1.6 + pow(nh, 12.0) * 0.15;
        vec3 R = reflect(-V, N);
        float fres = pow(1.0 - ndv, 3.0);
        // reflections only add light (a grey mix would wash the colour out): window streaks and the edge sheen
        vec3 refl = studio(R);
        col += pow(refl, vec3(3.0)) * (0.35 + 0.9 * fres) * flow;
        col += vec3(spec * flow);
        alpha = clamp(alpha + spec * flow * 0.6 + fres * 0.1, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha * uOpacity);
        #include <colorspace_fragment>
      }`})}function Zt(o){const t=et(o);return new bt({transparent:!1,depthWrite:!0,uniforms:{uThin:{value:t.thin},uDeep:{value:t.deep},uFoam:{value:t.foam},uTime:{value:0},uKey:{value:Pt},uEntry:{value:new dt(.3,0)},uFlow:{value:0},uHit:{value:new dt(0,0)},uHitT:{value:9},uFoamAmt:{value:0}},vertexShader:`
      varying vec2 vP; varying vec3 vV; varying vec3 vUp; varying vec3 vX; varying vec3 vY;
      void main(){
        vP = position.xy;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz);
        vUp = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
        vX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
        vY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      uniform vec3 uThin; uniform vec3 uDeep; uniform vec3 uFoam; uniform float uTime; uniform vec3 uKey;
      uniform vec2 uEntry; uniform float uFlow; uniform vec2 uHit; uniform float uHitT; uniform float uFoamAmt;
      varying vec2 vP; varying vec3 vV; varying vec3 vUp; varying vec3 vX; varying vec3 vY;
      ${Tt}
      // rings from a point: A sin(k d - w t) e^(-2.2 d); returns height and its gradient
      vec3 ring(vec2 p, vec2 c, float a, float k, float w, float t){
        vec2 d2 = p - c; float d = max(length(d2), 1e-3);
        float e = exp(-2.2 * d), ph = k * d - w * t;
        float h = a * sin(ph) * e;
        float dh = a * e * (k * cos(ph) - 2.2 * sin(ph));
        return vec3(h, dh * d2 / d);
      }
      void main(){
        float r = length(vP);
        // the stream's entry rings (flow-scaled) and the last catch (settling over 1.5 s)
        vec3 w = ring(vP, uEntry, 0.012 * uFlow, 28.0, 14.0, uTime);
        float hitA = 0.03 * exp(-uHitT * 2.4);
        w += ring(vP, uHit, hitA, 20.0, 11.0, uHitT);
        vec3 N = normalize(vUp - vX * w.y * 6.0 - vY * w.z * 6.0);
        vec3 V = normalize(vV);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        // deeper colour in the middle, thinner toward the wall; a lighter meniscus at the edge
        vec3 col = mix(uThin, uDeep, 0.72 + 0.25 * (1.0 - r));
        col = mix(col, uThin * 1.08, smoothstep(0.9, 0.99, r) * 0.7);
        // the near rim's shadow over the front third (the disc's -y faces the camera)
        col *= 1.0 - 0.32 * smoothstep(0.15, 0.95, -vP.y);
        vec3 R = reflect(-V, N);
        float fres = 0.08 + 0.6 * pow(1.0 - ndv, 4.0);
        col += pow(studio(R), vec3(3.0)) * (0.25 + 0.8 * fres);
        vec3 H = normalize(uKey + V);
        col += vec3(pow(max(dot(N, H), 0.0), 120.0) * 1.4);
        // entry collar: two rings growing out from where the stream goes in
        float de = length(vP - uEntry);
        for (int i = 0; i < 2; i++){
          float ph = fract(uTime / 0.26 + float(i) * 0.5);
          float rr = 0.05 + 0.12 * ph;
          col = mix(col, uFoam, uFlow * (1.0 - ph) * 0.7 * (1.0 - smoothstep(0.0, 0.022, abs(de - rr))));
        }
        // a wide ring from each catch
        float rh = 0.08 + 0.55 * clamp(uHitT / 0.4, 0.0, 1.0);
        col = mix(col, uFoam, exp(-uHitT * 4.0) * 0.6 * (1.0 - smoothstep(0.0, 0.03, abs(length(vP - uHit) - rh))));
        // foam: a bubbly patch round the entry and a broken ring along the wall
        float bub = vnoise(vP * 34.0 + vec2(0.0, uTime * 0.6)) * vnoise(vP * 13.0 - uTime * 0.3);
        float foamPatch = (1.0 - smoothstep(0.05, 0.2, de)) * uFlow + smoothstep(0.86, 0.97, r) * (0.35 + 0.65 * uFoamAmt);
        col = mix(col, uFoam, clamp(foamPatch * smoothstep(0.12, 0.35, bub) * (0.4 + 0.6 * max(uFoamAmt, uFlow)), 0.0, 0.85));
        // rising bubbles that pop
        vec2 g = floor(vP * 16.0); float hb = hash(g + floor(uTime * 1.3));
        vec2 cb = (g + 0.5) / 16.0; float pb = fract(uTime * 1.3 + hb);
        float b = step(0.86, hb) * (1.0 - smoothstep(0.012, 0.022, length(vP - cb))) * (1.0 - pb);
        col += b * 0.5 * max(uFoamAmt, uFlow);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`})}function $t(o,t){const l=et(t);for(const d of o)d.uniforms.uThin.value.copy(l.thin),d.uniforms.uDeep.value.copy(l.deep),d.uniforms.uFoam&&d.uniforms.uFoam.value.copy(l.foam)}const Jt={"bo-half":1.45,"bo-wheel":1.35,"bo-wheel-b":1.3,"yuzu-wheel":1.2,"gf-half":1.6,"gf-half-b":1.6,"gf-wheel":1.5,"gf-wheel-b":1.5,"lime-wheel":1.15,cherries3:1.6,cherries2:1.3,gentian:1.7,"gentian-b":1.6,"gentian-c":1.5,rosemary:2.1,ginger:1.5,anise:.95,"anise-b":1.3,ashwa:1.6,"ashwa-b":1.5,"ashwa-c":1.6,leaf:1.25,ice:.95,sugar:.6,"sugar-b":.6,"sugar-c":.55},Qt=new It,Ge=new Map;function Vt(o){return Ge.has(o)||Ge.set(o,new Promise(t=>Qt.load(Gt(o),l=>{l.colorSpace=Lt,l.anisotropy=4,t(l)},void 0,()=>t(null)))),Ge.get(o)}function eo(o){const t=Kt(o);return[...new Set([...t.citrus,...t.herb,...Ke.ashwa,...Ke.leaf,...Ke.sugar])]}const wt=o=>Promise.all(eo(o).map(Vt)),to=[[0,"citrus"],[0,"citrus"],[0,"citrus"],[1,"herb"],[1,"herb"],[2,"ashwa"],[2,"ashwa"],[3,"leaf"],[3,"leaf"],[4,"fizz"],[4,"fizz"],[5,"sugar"],[5,"sugar"]],oo=[[0,"citrus"],[0,"citrus"],[1,"herb"],[1,"herb"],[2,"ashwa"],[2,"ashwa"],[3,"leaf"],[4,"fizz"],[4,"fizz"],[5,"sugar"]],ao=new Ct(1,1);function no(o,t){const l={};return t.map(([d,w],S)=>{const P=w==="fizz"?["ice"]:Xt(o,w),B=l[w]=(l[w]??-1)+1,M=P[B%P.length],N=new At({transparent:!0,alphaTest:.03,depthWrite:!1,side:zt,toneMapped:!1,color:16184302}),L=new Qe(ao,N);L.visible=!1,L.renderOrder=2;const v={mesh:L,spec:{ing:d,kind:w},index:S,name:M,size:Jt[M]||1.2,aspect:1,ready:!1};return w==="fizz"||Vt(M).then(c=>{c&&(N.map=c,N.needsUpdate=!0,v.aspect=c.image.width/c.image.height,v.ready=!0)}),v})}function so(o,t,l=new h){const d=o.aspect;return d>=1?l.set(t,t/d,1):l.set(t*d,t,1)}const Ve=(o,t=0,l=1)=>Math.min(l,Math.max(t,o)),ye=o=>o<.5?4*o*o*o:1-(-2*o+2)**3/2,Xe=o=>1-(1-o)**3,re=(o,t,l)=>Ve((o-t)/(l-t)),St=16,Ze=40,io=Math.tan(X.degToRad(St/2)),$e=-.2,Pe=3.7,Je=_.yTop+.3,xt=6,Mt=.95,ae=.8,le=[.3,.8],ge=.55,ro=.07;function lo(o,t,l){const d=(o+1)*(t+1),w=new Float32Array(d*3),S=new Float32Array(d*3),P=new Float32Array(d*2),B=[];for(let i=0;i<o;i++)for(let s=0;s<t;s++){const u=i*(t+1)+s,g=u+1,y=u+t+1,F=y+1;B.push(u,y,g,g,y,F)}for(let i=0;i<=o;i++)for(let s=0;s<=t;s++){const u=(i*(t+1)+s)*2;P[u]=i/o,P[u+1]=s/t}const M=new Bt;M.setAttribute("position",new De(w,3)),M.setAttribute("normal",new De(S,3)),M.setAttribute("aUV",new De(P,2)),M.setIndex(B);const N=new Qe(M,l);N.frustumCulled=!1,N.renderOrder=1,N.visible=!1;const L=new h,v=new h,c=new h,k=new h,T=new h(0,0,1),j=i=>Math.sqrt(Math.max(0,1-(1-Ve(i))**2));function m(i,s,u,g,y){const F=i.dur;for(let A=0;A<=o;A++){const b=A/o,C=b*F;i.at(C,L,v),c.crossVectors(v,T),c.lengthSq()<1e-6&&c.set(1,0,0),c.normalize(),k.crossVectors(v,c).normalize();let U=0;if(b>=s&&b<=u){U=g*(1-.35*b)*(1+.18*b*b*Math.sin(b*40-y*26)),U*=(s>0?j((b-s)/.04):1)*(u<1?j((u-b)/.04):1);const R=i.lead||0;b<R+.12&&(U*=1+.25*(1-Math.max(0,b-R)/.12))}for(let R=0;R<=t;R++){const D=R/t*Math.PI*2,ce=Math.cos(D),J=Math.sin(D),te=(A*(t+1)+R)*3,ne=c.x*ce+k.x*J,ue=c.y*ce+k.y*J,Z=c.z*ce+k.z*J;w[te]=L.x+ne*U,w[te+1]=L.y+ue*U,w[te+2]=L.z+Z*U,S[te]=ne,S[te+1]=ue,S[te+2]=Z}}M.attributes.position.needsUpdate=!0,M.attributes.normal.needsUpdate=!0}return{mesh:N,update:m}}function co(){const o=new h,t=new h,l=new h,d=new h,w=new h,S=new h;let P=1,B=ge,M=.1,N=0,L=0,v=0,c=0;const k={dur:ge,set(T,j,m,i,s,u,g){o.copy(T),t.copy(j),P=m,l.copy(i),d.copy(s),g?(w.copy(g),c=ro,S.subVectors(o,w)):c=0,N=t.y-P*B;const y=Math.max(.001,l.y-d.y),F=Math.max(0,-N);M=(-F+Math.sqrt(F*F+2*P*y))/P,L=X.clamp(t.x*M,-u,u),v=X.clamp(t.z*M,-u,u),k.dur=c+B+M,k.lead=c/k.dur},at(T,j,m){if(T<c){const i=T/c,s=i*i,u=s*i,g=2*u-3*s+1,y=u-2*s+i,F=-2*u+3*s,A=u-s,b=6*s-6*i,C=3*s-4*i+1,U=-6*s+6*i,R=3*s-2*i;j.set(g*w.x+y*S.x+F*o.x+A*t.x*c,g*w.y+y*S.y+F*o.y+A*t.y*c,g*w.z+y*S.z+F*o.z+A*t.z*c),m.set(b*w.x+C*S.x+U*o.x+R*t.x*c,b*w.y+C*S.y+U*o.y+R*t.y*c,b*w.z+C*S.z+U*o.z+R*t.z*c),m.lengthSq()<1e-9&&m.copy(S),m.normalize();return}if(T-=c,T<=B)j.set(o.x+t.x*T,o.y+t.y*T-.5*P*T*T,o.z+t.z*T),m.set(t.x,t.y-P*T,t.z);else{const i=Math.min(T-B,M),s=i/M,u=s*s,g=u*s,y=2*g-3*u+1,F=g-2*u+s,A=-2*g+3*u,b=6*u-6*s,C=3*u-4*s+1,U=-6*u+6*s;j.set(y*l.x+F*L+A*d.x,l.y+N*i-.5*P*i*i,y*l.z+F*v+A*d.z),m.set((b*l.x+C*L+U*d.x)/M,N-P*i,(b*l.z+C*v+U*d.z)/M)}m.normalize()}};return k}async function fo(o,t,{hero:l,heroTilt:d=0,heroApi:w,lander:S,catcher:P,pin:B,onCatch:M,onLand:N,onProgress:L}={}){await Wt();const v=matchMedia("(max-width: 760px)").matches,c=Et(o,{fov:St,z:Ze,dpr:v?1.5:2}),{scene:k,renderer:T}=c,j=v?1024:2048;wt(t);const m=vt({poppable:!0}),i=new yt;i.add(m.group),k.add(i),m.setLabel(Ie(t,j,T));const s=vt({open:!0,condensation:!v}),u=new yt;u.add(s.group),k.add(u),s.group.rotation.set(.34,$e+.12,.03),s.setLabel(Ie(t,j,T));const g=Zt(t),y=new Qe(new _t(1,64),g);y.rotation.x=-Math.PI/2,y.visible=!1,s.group.add(y);const F=new Le,A=a=>F.set(a.liquid?.deep||a.base);A(t);const b=gt(t),C=lo(v?40:56,v?12:16,b);k.add(C.mesh);const U=v?40:80,R=gt(t,{drop:!0}),D=new jt(new Yt(.05,10,8),R,U);D.frustumCulled=!1,D.count=0,D.renderOrder=1,k.add(D);const ce=Array.from({length:U},()=>({p:new h,v:new h,life:0,s:1,floor:-1e9})),J=new qt,te=v?oo:to;let ne=[],ue=11;const Z=()=>(ue=ue*16807%2147483647)/2147483647;function tt(a,r=0){ne.forEach(n=>k.remove(n.mesh)),ue=11,ne=no(a,te).map((n,e,p)=>(k.add(n.mesh),n.mark=le[0]+e/Math.max(1,p.length-1)*(le[1]-le[0]),n.u=r>=n.mark?1:0,n.spin0=Z()*Math.PI*2,n.spin=(Z()<.5?-1:1)*(2.2+Z()*2.4),n.phase=Z()*6,n.tumble=2+Z()*2.5,n.jit=new h((Z()-.5)*.4,0,(Z()-.5)*.3),n.lift=.25+Z()*.2,n))}tt(t);const ot=()=>o.clientWidth||innerWidth,we=()=>o.clientHeight||innerHeight,Se=(a=0)=>we()/(2*(Ze-a)*io),ke=(a,r,n,e)=>{const p=Se(n);return e.set((a-ot()/2)/p,-(r-we()/2)/p,n)},he=a=>a.getBoundingClientRect(),at=new h,nt=new h,st=new h,it=new h,Y=new h,fe=new h,Ae=new h,oe=new h,xe=new h,Me=new h,Fe=new h,kt=new h(0,1,0),W=new h,me=new h,Ce=new h,Ft=new h,K={x:.06,y:$e,z:-.08};let We=1,Ee=1,H=1,se=0,O=0,q=0,ie=-1,_e=-1,je=-10,be=-1,pe=_.yTop-1.4,de=.9,Ue=!1,Ye=0,rt=0,qe=0;const He=new h,Oe=new Set;let lt="",ct=!1,ut=-1,G=0,$=0;function ht(){return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h"))||64}let ze=ht();addEventListener("resize",()=>{ze=ht()},{passive:!0});let ft=-1;function mt(){const a=he(B),r=Math.max(0,Math.round(we()-a.bottom));r!==ft&&(ft=r,o.style.clipPath=r>0?`inset(0 0 ${r}px 0)`:"");const n=a.top+scrollY;if(se=Ve(scrollY/Math.max(1,n-ze)),O=Ve((ze-a.top)/Math.max(1,a.height-(we()-ze))),l){const V=he(l),z=(l.offsetHeight||V.height)/5.485;We=z/Se(0),ke(V.left+V.width/2+Math.sin(d)*.1*z,V.top+V.height/2+Math.cos(d)*.1*z,0,at)}const e=he(S);Ee=e.height*.92/Se(0)/Pe,ke(e.left+e.width/2,e.top+e.height/2,0,nt);const p=he(P);H=p.height/Se(xt)/Pe,ke(p.left+p.width/2,p.top+p.height/2,xt,it),ke(e.left+e.width/2-(v?.06:.07)*ot(),e.top+e.height*.3,0,st)}function Q(a,r,n,e,p=1.1,V=1,z=-1e9){for(let f=0;f<U&&a>0;f++){const x=ce[f];x.life>0||(x.p.copy(r),x.v.copy(n),x.v.x+=(Math.random()-.5)*e,x.v.y+=(Math.random()-.5)*e,x.v.z+=(Math.random()-.5)*e*.5,x.life=p*(.7+Math.random()*.5),x.s=V,x.floor=z,a--)}}function Ut(){const a=ye(se),r=i.position;r.lerpVectors(at,nt,a);const n=Math.sin(Math.PI*Ve(se*1.05))*(v?1.6:2.2)*(We+Ee)*.5;r.y+=n;const e=X.lerp(We,Ee,a),p=-Math.PI*2*ye(re(se,.08,.92)),V=ye(re(O,.2,.31))*(1-ye(re(O,.88,.97)));r.lerp(st,V);const z=X.degToRad(128)*V;let f=0;se>=1&&ie<0&&(ie=q,Q(6,W.copy(r).setY(r.y-Pe*e*.5),me.set(0,2,0),2.5,.5,.6)),se<.98&&ie>=0&&(ie=-1);const x=ie>=0&&V<.04;if(x!==ct&&(ct=x,N?.(x)),ie>=0){const pt=q-ie;f=Math.exp(-6*pt)*Math.sin(pt*22)*.14}i.scale.set(e*(1+f*.6),e*(1-f),e*(1+f*.6));const E=m.group.rotation,ve=.42*Math.sin(Math.PI*re(O,.03,.24));E.x=X.lerp(K.x,.22,a)+ve,E.y=X.lerp(K.y,$e,a),E.z=X.lerp(K.z,-.04,a),i.rotation.set(0,0,p+z+d*(1-a)),i.rotation.y=-Math.atan2(r.x,Ze)*(1-a)*.8;const ee=re(O,.06,.12),I=re(O,.13,.23);return m.tab.rotation.x=-1.05*ye(ee)*(1-I),m.lid.position.set(Xe(I)*3.4,Xe(I)*4.2,Xe(I)*1.6),m.lid.rotation.set(I*7,0,I*4.2),m.lid.scale.setScalar(1-I*.35),m.lid.visible=I<.98,m.inside.visible=I>.02,i.updateMatrixWorld(),I>.05&&_e<0&&(_e=q,Y.set(0,Je,0),m.group.localToWorld(Y),Q(v?14:22,Y,W.set(0,6*e,0),5*e,.9,e*1.4)),I<=.01&&(_e=-1),Y.set(0,Je-.3,0),m.group.localToWorld(Y),fe.set(-.62,Je-.06,.05),m.group.localToWorld(fe),Ae.set(-.3,_.yTop-.45,.05),m.group.localToWorld(Ae),{theta:z,sc:e}}function Ht(){u.position.copy(it);const a=ye(re(O,le[0]+.02,le[1]+.08));pe=X.lerp(_.yTop-1.4,_.yTop+.16,a)+Math.sin(q*9)*.01*a,de=_.R*(.86+.11*(_.yTop+.3-pe)/(_.yTop+.3-_.yBottom-.1))+.004,Ue=pe>_.yTop-.6,y.visible=a>.002,y.position.y=pe,y.scale.setScalar(de);const r=q-je;qe=Math.exp(-4*r)*Math.sin(r*12)*.05,y.rotation.set(-Math.PI/2+qe*.6,qe,0);const n=Math.exp(-5*r)*Math.sin(r*18)*.03;u.scale.set(H*(1+n),H*(1-n),H*(1+n)),s.inside.material.emissive.copy(F).multiplyScalar(.18*a),u.updateMatrixWorld(),oe.set(0,_.yTop+.2,0),s.group.localToWorld(oe),Me.set(.25*_.R*(Y.x>oe.x?1:-1),pe,.05),xe.copy(Me),s.group.localToWorld(xe),Fe.set(Me.x*2.2,_.yTop+.42,.05),s.group.localToWorld(Fe),g.uniforms.uEntry.value.set(Me.x/de,-Me.z/de),g.uniforms.uTime.value=q,g.uniforms.uHitT.value=r,g.uniforms.uFoamAmt.value=Math.exp(-r/2)*(je>0?1:0);const e=he(P);u.visible=e.bottom>-40&&e.top<we()+40}const Ot=new h;function Nt(a,r){for(const e of ne){const p=O>=e.mark?1:0,V=e.u;e.u<p?e.u=Math.min(1,e.u+a/Mt):e.u>p&&(e.u=Math.max(0,e.u-a/(Mt*.7)));const z=e.u;if(e.mesh.visible=e.ready&&e.spec.kind!=="fizz"&&z>.001&&z<.999,e.spec.kind==="fizz"&&V===0&&z>0)for(let I=0;I<4;I++)Q(5,Y,W.subVectors(oe,Y).multiplyScalar(1.1+I*.15).setY((oe.y-Y.y)*.6+4*r),2.6*r,.9,r*(.9+Math.random()*.8));if(V<ae&&z>=ae?(je=q,e.spec.ing,Oe.add(e),g.uniforms.uHit.value.set(e.jit.x/de,-e.jit.z/de),He.set(e.jit.x,pe+.02,e.jit.z),s.group.localToWorld(He),Ue?Q(v?9:14,He,W.set(0,3.4*H,.4),3.2*H,.55,H*.75,He.y-.02):Q(4,oe,W.set(0,3.2,1),3,.6,H*.8)):V>=ae&&z<ae&&Oe.delete(e),!e.mesh.visible)continue;const f=Math.min(1,z/ae);W.copy(oe).add(Ot.copy(e.jit).multiplyScalar(H)),Ce.lerpVectors(Y,W,.45),Ce.y=Math.max(Y.y,W.y)+(.5+e.lift)*.42*Y.distanceTo(W);const x=1-f;e.mesh.position.set(0,0,0).addScaledVector(Y,x*x).addScaledVector(Ce,2*x*f).addScaledVector(W,f*f);const E=z>ae?(z-ae)/(1-ae):0;E&&(e.mesh.position.y-=E*Pe*.45*H),e.mesh.rotation.set(Math.sin(e.phase*1.7+f*2.2)*.3,Math.sin(e.phase+f*e.tumble)*.7,e.spin0+e.spin*f);const ve=z<.07?z/.07:1;let ee=X.lerp(r*1.25,r*1.6,f)*e.size*ve*(1-.4*E);v&&(ee=Math.min(ee,.45*Pe*H)),e.mesh.scale.copy(so(e,ee,Ft))}be=-1;for(const e of ne)O>=e.mark&&(be=Math.max(be,e.spec.ing));const n=be+":"+Oe.size;n!==lt&&(lt=n,M?.(be,new Set([...Oe].map(e=>e.spec.ing))))}const Ne=new h,Re=co();function Rt(a,r,n){const e=r>X.degToRad(100)&&O>le[0]-.03&&O<le[1]+.06;e&&$>0&&$>=G&&(G=0,$=0),(e||G>0)&&(G=Math.min(1,G+a/Re.dur)),!e&&G>0&&($=Math.min(1,$+a/Re.dur)),$>=1&&(G=0,$=0);const p=18*n;W.subVectors(Fe,fe),Ne.set(W.x/ge,W.y/ge+.5*p*ge,W.z/ge),Re.set(fe,Ne,p,Fe,xe,1.4*_.R*H,Ae),C.mesh.visible=G>0,G>0&&C.update(Re,$,G,.2*n,q),b.uniforms.uTime.value=q,R.uniforms.uTime.value=q;const V=G>=1&&$<.05;if(Ye+=((V&&y.visible?1:0)-Ye)*Math.min(1,a*6),g.uniforms.uFlow.value=Ue?Ye:0,e&&G<1&&Math.random()<a*10&&Q(1,fe,me.copy(Ne).multiplyScalar(.9),.8*n,.6,n*.9),!e&&$>0&&$<.6&&Math.random()<a*14&&Q(1,fe,me.copy(Ne).multiplyScalar(.85),.6*n,.6,n*.8),V&&q>=rt)if(rt=q+.09+Math.random()*.05,Ue){const f=5+Math.floor(Math.random()*4),x=Math.sqrt(2*p*.32*H);for(let E=0;E<f;E++){const ve=Math.random()*Math.PI*2,ee=X.degToRad(55+Math.random()*20);Q(1,xe,me.set(Math.cos(ve)*Math.cos(ee),Math.sin(ee),Math.sin(ve)*Math.cos(ee)*.6).multiplyScalar(x*(.7+Math.random()*.45)),0,.35+Math.random()*.25,H*(.35+Math.random()*.3),xe.y-.01)}}else Math.random()<.35&&Q(1,oe,me.set(.4,2.6*H,.6),1.6*H,.45,H*.45);let z=0;for(const f of ce){if(f.life<=0)continue;if(f.life-=a,f.v.y-=p*a,f.p.addScaledVector(f.v,a),f.v.y<0&&f.p.y<f.floor){f.life=0;continue}J.position.copy(f.p);const x=f.v.length(),E=Math.abs(f.s)*Math.min(1,f.life*3);x>.001?J.quaternion.setFromUnitVectors(kt,me.copy(f.v).divideScalar(x)):J.quaternion.identity(),J.scale.set(E,E*(1+Math.min(1.6,x*.06/Math.max(.2,n))),E),J.updateMatrix(),D.setMatrixAt(z++,J.matrix)}D.count=z,D.instanceMatrix.needsUpdate=!0}c.ticks.add(a=>{q+=a;const r=w?.();if(r?.stage.running){const p=r.can.group.rotation;K.x=p.x,K.y=p.y,K.z=p.z,r.stage.stop()}mt();const{theta:n,sc:e}=Ut();Ht(),Nt(a,e),Rt(a,n,e),Math.abs(O-ut)>.002&&(ut=O,L?.(O))});let Te=!1;function Be(){const a=he(B),r=scrollY>2&&a.bottom>ze*.5;if(r===Te)return;Te=r,o.classList.toggle("is-on",Te);const n=w?.();if(Te){if(n){const e=n.can.group.rotation;K.x=e.x,K.y=e.y,K.z=e.z,n.stage.stop()}l?.closest(".hero")?.classList.add("is-handed"),c.start()}else c.stop(),l?.closest(".hero")?.classList.remove("is-handed"),n&&scrollY<=2&&(n.can.group.rotation.set(K.x,K.y,K.z),n.stage.start())}return addEventListener("scroll",Be,{passive:!0}),addEventListener("resize",Be,{passive:!0}),mt(),Be(),C.mesh.visible=y.visible=!0,D.count=1,T.compile(k,c.camera),C.mesh.visible=y.visible=!1,D.count=0,c.renderOnce(),{setFlavour(a){$t([b,R,g],a),A(a),m.setLabel(Ie(a,j,T)),s.setLabel(Ie(a,j,T)),wt(a),tt(a,O)},jump(a){se=1,O=a},stage:c,get active(){return Te}}}export{fo as mountPour};
