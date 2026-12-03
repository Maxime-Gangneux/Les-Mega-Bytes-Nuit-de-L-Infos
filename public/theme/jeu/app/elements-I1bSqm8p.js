/* eslint-disable */
import{r as e,t}from"./index-CrZZaD2b.js";import{C as n,D as r,H as i,I as a,L as o,Q as s,S as c,T as l,U as u,W as d,Y as f,Z as p,_ as m,b as h,et as g,g as _,h as v,k as y,nt as b,q as x,v as S,w as C,z as w}from"./three-D6mBnu1w.js";function T({haut:e=`#1a0f3d`,horizon:t=`#5b3a9e`,bas:n=`#120a2a`,nebuleuseA:i=`#ff7ac8`,nebuleuseB:o=`#59d6ff`,etoiles:l=900}={}){let u=new r;u.name=`Ciel`;let f=new p({side:1,depthWrite:!1,uniforms:{uHaut:{value:new c(e)},uHorizon:{value:new c(t)},uBas:{value:new c(n)},uNebA:{value:new c(i)},uNebB:{value:new c(o)}},vertexShader:`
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
    `}),h=new a(new s(300,48,24),f);h.frustumCulled=!1,h.renderOrder=-10,u.add(h);let g=new Float32Array(l*3),v=new Float32Array(l);for(let e=0;e<l;e++){let t=new b().randomDirection();t.y<-.2&&(t.y=-t.y),t.multiplyScalar(250),g.set([t.x,t.y,t.z],e*3),v[e]=Math.random()}let y=new m;y.setAttribute(`position`,new _(g,3)),y.setAttribute(`aTaille`,new _(v,1));let x=new p({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTemps:{value:0},uPixel:{value:Math.min(window.devicePixelRatio,2)}},vertexShader:`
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
    `}),S=new d(y,x);return S.frustumCulled=!1,S.renderOrder=-9,u.add(S),u.userData.update=(e,t)=>{x.uniforms.uTemps.value=e,u.position.copy(t.position)},u}var E=class{static modeles=[];constructor(e){this.ctx=e,this.racine=new r,this.nom=`Salle`,this.obstacles=[],this.bloqueursCamera=[],this.interactifs=[],this.portails=[],this.apparitions={depart:{position:new b,orientation:0}},this.animations=[],this.tireur=!1}async construire(){}update(e,t){this.ciel?.userData.update(t,this.ctx.camera);for(let n of this.animations)n(e,t);this.animer?.(e,t)}ajouter(...e){return this.racine.add(...e),e[0]}ajouterCiel(e){this.ciel=T(e),this.racine.add(this.ciel)}ajouterEclairage({ciel:e=`#c9b8ff`,sol:t=`#3b2a5c`,intensiteAmbiante:n=.9,soleil:r=`#fff1dc`,intensiteSoleil:i=1.7,taille:a=20}={}){let o=this.ctx.qualite;this.ajouter(new y(e,t,n));let s=new l(r,i);return s.position.set(8,18,10),s.castShadow=o.ombres,o.ombres&&(s.shadow.mapSize.set(o.tailleOmbre,o.tailleOmbre),s.shadow.camera.left=-a,s.shadow.camera.right=a,s.shadow.camera.top=a,s.shadow.camera.bottom=-a,s.shadow.camera.near=1,s.shadow.camera.far=60,s.shadow.bias=-4e-4,s.shadow.normalBias=.03,s.shadow.radius=4),this.ajouter(s,s.target),s}ajouterMur(e,n,r,i,o,s){let c=new a(new v(r,o,i),s);return c.position.set(e,o/2,n),c.castShadow=!0,c.receiveShadow=!0,this.ajouter(c),this.obstacles.push(t(e,n,r,i)),this.bloqueursCamera.push(c),c}ajouterObstacle(e,n,r,i){this.obstacles.push(t(e,n,r,i))}dispose(){e(this.racine),this.racine.removeFromParent(),this.ctx.loader.liberer(this.constructor.modeles)}};function D(e,{largeur:t=512,hauteur:n=128,fond:r=`#1c1440`,couleur:i=`#ffffff`,bord:a=`#7be0ff`,taille:o=56}={}){let s=document.createElement(`canvas`);s.width=t,s.height=n;let c=s.getContext(`2d`);c.fillStyle=r,c.beginPath(),c.roundRect(4,4,t-8,n-8,n*.3),c.fill(),c.lineWidth=6,c.strokeStyle=a,c.stroke(),c.font=`800 ${o}px Nunito, "Segoe UI", system-ui, sans-serif`,c.textAlign=`center`,c.textBaseline=`middle`,c.fillStyle=i,c.shadowColor=a,c.shadowBlur=12,c.fillText(e,t/2,n/2+2);let l=new S(s);return l.colorSpace=f,l.anisotropy=4,l}function O(e,t={}){let{largeur:n=2.4,couleurBord:r=`#7be0ff`}=t,s=D(e,{bord:r,...t.texture}),c=new a(new i(n,n/4),new o({map:s,transparent:!0,toneMapped:!1}));return c.material.color.setScalar(.95),c}function k({claire:e=`#d9a46c`,foncee:t=`#a8703f`}={}){let n=document.createElement(`canvas`);n.width=n.height=512;let r=n.getContext(`2d`),i=new c(e),a=new c(t);for(let e=0;e<8;e++){let t=-(e*173%256);for(;t<512;){let n=160+(e*31+t)%5*40;r.fillStyle=`#${i.clone().lerp(a,.25+.5*Math.abs(Math.sin(e*12.9+t*.07))).getHexString()}`,r.fillRect(t,e*64,n,64),r.strokeStyle=`rgba(80,40,10,0.08)`,r.lineWidth=2;for(let i=0;i<4;i++){r.beginPath();let a=e*64+8+i*16;r.moveTo(t,a),r.bezierCurveTo(t+n*.3,a+4,t+n*.6,a-4,t+n,a),r.stroke()}r.fillStyle=`rgba(40,20,5,0.35)`,r.fillRect(t,e*64,2,64),t+=n}r.fillStyle=`rgba(40,20,5,0.4)`,r.fillRect(0,e*64,512,2)}let o=new S(n);return o.colorSpace=f,o.wrapS=o.wrapT=x,o.anisotropy=8,o}function A(e){return new p({transparent:!0,depthWrite:!1,side:2,uniforms:{uTemps:{value:0},uCouleur:{value:new c(e)}},vertexShader:`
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
    `})}function j({texte:e,couleur:t=`#7be0ff`,lumiere:n=!0}){let i=new r,o=new w({color:`#ffffff`,emissive:t,emissiveIntensity:2.4,roughness:.3}),s=new a(new g(1.25,.12,16,64),o);s.position.y=1.55,i.add(s);let c=new a(new h(1.2,48),A(t));c.position.y=1.55,i.add(c);let l=new a(new C(1.5,1.6,.16,48),new w({color:`#2a2148`,roughness:.4,metalness:.4,emissive:t,emissiveIntensity:.25}));l.position.y=.08,l.receiveShadow=!0,i.add(l);let d=O(e,{couleurBord:t,largeur:2.6});if(d.position.set(0,3.35,.05),i.add(d),n){let e=new u(t,6,7,1.6);e.position.set(0,1.6,.8),i.add(e)}return{objet:i,animer:(e,t)=>{c.material.uniforms.uTemps.value=t,s.rotation.z=Math.sin(t*.8)*.05,o.emissiveIntensity=2.2+Math.sin(t*3)*.4}}}function M({hauteur:e=4,rayon:t=1,couleur:r=`#fff3d6`,opacite:i=.16}={}){let o=new n(t,e,32,1,!0);o.translate(0,-e/2,0);let s=new p({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uCouleur:{value:new c(r)},uOpacite:{value:i},uHauteur:{value:e}},vertexShader:`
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
    `});return new a(o,s)}export{E as a,k as i,O as n,j as r,M as t};