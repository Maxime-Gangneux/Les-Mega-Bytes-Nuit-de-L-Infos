/* eslint-disable */
import{r as e,t}from"./index-CtDs_MMC.js";import{C as n,D as r,F as i,G as a,H as o,L as s,P as c,Q as l,S as u,T as d,U as f,V as p,X as m,Y as h,b as g,g as _,h as v,m as y,p as b,q as x,tt as S,v as C,x as w}from"./three-Do_zJqY3.js";function T({haut:e=`#1a0f3d`,horizon:t=`#5b3a9e`,bas:n=`#120a2a`,nebuleuseA:r=`#ff7ac8`,nebuleuseB:i=`#59d6ff`,etoiles:a=900}={}){let o=new d;o.name=`Ciel`;let s=new h({side:1,depthWrite:!1,uniforms:{uHaut:{value:new g(e)},uHorizon:{value:new g(t)},uBas:{value:new g(n)},uNebA:{value:new g(r)},uNebB:{value:new g(i)}},vertexShader:`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }
    `,fragmentShader:`
      uniform vec3 uHaut, uHorizon, uBas, uNebA, uNebB;
      varying vec3 vDir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float bruit(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float n = mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        return n;
      }
      float fbm(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * bruit(p); p *= 2.03; a *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = h > 0.0 ? mix(uHorizon, uHaut, pow(h, 0.6)) : mix(uHorizon, uBas, pow(-h, 0.5));
        float n1 = smoothstep(0.45, 0.85, fbm(d * 2.5 + vec3(3.0)));
        float n2 = smoothstep(0.5, 0.9, fbm(d * 3.1 + vec3(-7.0, 1.0, 4.0)));
        c += uNebA * n1 * 0.35 + uNebB * n2 * 0.3;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),l=new c(new m(300,48,24),s);l.frustumCulled=!1,l.renderOrder=-10,o.add(l);let u=new Float32Array(a*3),p=new Float32Array(a);for(let e=0;e<a;e++){let t=new S().randomDirection();t.y<-.2&&(t.y=-t.y),t.multiplyScalar(250),u.set([t.x,t.y,t.z],e*3),p[e]=Math.random()}let _=new v;_.setAttribute(`position`,new y(u,3)),_.setAttribute(`aTaille`,new y(p,1));let b=new h({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTemps:{value:0},uPixel:{value:Math.min(window.devicePixelRatio,2)}},vertexShader:`
      attribute float aTaille;
      uniform float uTemps, uPixel;
      varying float vEclat;
      void main() {
        vEclat = 0.55 + 0.45 * sin(uTemps * (1.0 + aTaille * 2.0) + aTaille * 40.0);
        gl_PointSize = (1.5 + aTaille * 2.5) * uPixel;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w * 0.9999;
      }
    `,fragmentShader:`
      varying float vEclat;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vEclat;
        gl_FragColor = vec4(vec3(1.4, 1.35, 1.6) * a, a);
      }
    `}),x=new f(_,b);return x.frustumCulled=!1,x.renderOrder=-9,o.add(x),o.userData.update=(e,t)=>{b.uniforms.uTemps.value=e,o.position.copy(t.position)},o}var E=class{static modeles=[];constructor(e){this.ctx=e,this.racine=new d,this.nom=`Salle`,this.obstacles=[],this.bloqueursCamera=[],this.interactifs=[],this.portails=[],this.apparitions={depart:{position:new S,orientation:0}},this.animations=[],this.tireur=!1}async construire(){}update(e,t){this.ciel?.userData.update(t,this.ctx.camera);for(let n of this.animations)n(e,t);this.animer?.(e,t)}ajouter(...e){return this.racine.add(...e),e[0]}ajouterCiel(e){this.ciel=T(e),this.racine.add(this.ciel)}ajouterEclairage({ciel:e=`#c9b8ff`,sol:t=`#3b2a5c`,intensiteAmbiante:i=.9,soleil:a=`#fff1dc`,intensiteSoleil:o=1.7,taille:s=20}={}){let c=this.ctx.qualite;this.ajouter(new r(e,t,i));let l=new n(a,o);return l.position.set(8,18,10),l.castShadow=c.ombres,c.ombres&&(l.shadow.mapSize.set(c.tailleOmbre,c.tailleOmbre),l.shadow.camera.left=-s,l.shadow.camera.right=s,l.shadow.camera.top=s,l.shadow.camera.bottom=-s,l.shadow.camera.near=1,l.shadow.camera.far=60,l.shadow.bias=-4e-4,l.shadow.normalBias=.03,l.shadow.radius=4),this.ajouter(l,l.target),l}ajouterMur(e,n,r,i,a,o){let s=new c(new b(r,a,i),o);return s.position.set(e,a/2,n),s.castShadow=!0,s.receiveShadow=!0,this.ajouter(s),this.obstacles.push(t(e,n,r,i)),this.bloqueursCamera.push(s),s}ajouterObstacle(e,n,r,i){this.obstacles.push(t(e,n,r,i))}dispose(){e(this.racine),this.racine.removeFromParent(),this.ctx.loader.liberer(this.constructor.modeles)}};function D(e,{largeur:t=512,hauteur:n=128,fond:r=`#1c1440`,couleur:i=`#ffffff`,bord:a=`#7be0ff`,taille:o=56}={}){let s=document.createElement(`canvas`);s.width=t,s.height=n;let c=s.getContext(`2d`);c.fillStyle=r,c.beginPath(),c.roundRect(4,4,t-8,n-8,n*.3),c.fill(),c.lineWidth=6,c.strokeStyle=a,c.stroke(),c.font=`800 ${o}px Nunito, "Segoe UI", system-ui, sans-serif`,c.textAlign=`center`,c.textBaseline=`middle`,c.fillStyle=i,c.shadowColor=a,c.shadowBlur=12,c.fillText(e,t/2,n/2+2);let l=new _(s);return l.colorSpace=x,l.anisotropy=4,l}function O(e,t={}){let{largeur:n=2.4,couleurBord:r=`#7be0ff`}=t,a=D(e,{bord:r,...t.texture}),o=new c(new p(n,n/4),new i({map:a,transparent:!0,toneMapped:!1}));return o.material.color.setScalar(.95),o}function k({claire:e=`#d9a46c`,foncee:t=`#a8703f`}={}){let n=document.createElement(`canvas`);n.width=n.height=512;let r=n.getContext(`2d`),i=new g(e),o=new g(t);for(let e=0;e<8;e++){let t=-(e*173%256);for(;t<512;){let n=160+(e*31+t)%5*40;r.fillStyle=`#${i.clone().lerp(o,.25+.5*Math.abs(Math.sin(e*12.9+t*.07))).getHexString()}`,r.fillRect(t,e*64,n,64),r.strokeStyle=`rgba(80,40,10,0.08)`,r.lineWidth=2;for(let i=0;i<4;i++){r.beginPath();let a=e*64+8+i*16;r.moveTo(t,a),r.bezierCurveTo(t+n*.3,a+4,t+n*.6,a-4,t+n,a),r.stroke()}r.fillStyle=`rgba(40,20,5,0.35)`,r.fillRect(t,e*64,2,64),t+=n}r.fillStyle=`rgba(40,20,5,0.4)`,r.fillRect(0,e*64,512,2)}let s=new _(n);return s.colorSpace=x,s.wrapS=s.wrapT=a,s.anisotropy=8,s}function A(e){return new h({transparent:!0,depthWrite:!1,side:2,uniforms:{uTemps:{value:0},uCouleur:{value:new g(e)}},vertexShader:`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,fragmentShader:`
      uniform float uTemps; uniform vec3 uCouleur; varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float a = atan(p.y, p.x);
        float spirale = sin(a * 3.0 + r * 10.0 - uTemps * 3.0) * 0.5 + 0.5;
        float coeur = smoothstep(1.0, 0.0, r);
        vec3 c = mix(uCouleur * 0.6, vec3(1.0), pow(coeur, 3.0) * 0.6) * (0.6 + spirale * 0.8);
        float alpha = smoothstep(1.0, 0.85, r) * (0.55 + 0.35 * spirale);
        gl_FragColor = vec4(c * 1.6, alpha);
      }
    `})}function j({texte:e,couleur:t=`#7be0ff`,lumiere:n=!0}){let r=new d,i=new s({color:`#ffffff`,emissive:t,emissiveIntensity:2.4,roughness:.3}),a=new c(new l(1.25,.12,16,64),i);a.position.y=1.55,r.add(a);let f=new c(new C(1.2,48),A(t));f.position.y=1.55,r.add(f);let p=new c(new u(1.5,1.6,.16,48),new s({color:`#2a2148`,roughness:.4,metalness:.4,emissive:t,emissiveIntensity:.25}));p.position.y=.08,p.receiveShadow=!0,r.add(p);let m=O(e,{couleurBord:t,largeur:2.6});if(m.position.set(0,3.35,.05),r.add(m),n){let e=new o(t,6,7,1.6);e.position.set(0,1.6,.8),r.add(e)}return{objet:r,animer:(e,t)=>{f.material.uniforms.uTemps.value=t,a.rotation.z=Math.sin(t*.8)*.05,i.emissiveIntensity=2.2+Math.sin(t*3)*.4}}}function M({hauteur:e=4,rayon:t=1,couleur:n=`#fff3d6`,opacite:r=.16}={}){let i=new w(t,e,32,1,!0);i.translate(0,-e/2,0);let a=new h({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uCouleur:{value:new g(n)},uOpacite:{value:r},uHauteur:{value:e}},vertexShader:`
      varying float vH; varying vec3 vNormale; varying vec3 vVue;
      uniform float uHauteur;
      void main() {
        vH = -position.y / uHauteur;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormale = normalize(normalMatrix * normal);
        vVue = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      uniform vec3 uCouleur; uniform float uOpacite; varying float vH; varying vec3 vNormale; varying vec3 vVue;
      void main() {
        float bord = pow(abs(dot(vNormale, vVue)), 1.5);
        float a = uOpacite * bord * (1.0 - vH * 0.85);
        gl_FragColor = vec4(uCouleur * a, a);
      }
    `});return new c(i,a)}export{E as a,k as i,O as n,j as r,M as t};