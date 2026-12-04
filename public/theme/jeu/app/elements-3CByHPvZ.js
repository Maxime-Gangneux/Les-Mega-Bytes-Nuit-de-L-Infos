/* eslint-disable */
import{o as e,t}from"./index-BLbjsPeR.js";import{A as n,D as r,E as i,G as a,H as o,J as s,M as c,P as l,U as u,X as d,Y as f,at as p,b as m,it as h,k as g,lt as _,nt as v,st as y,v as b,w as x,x as S,y as C}from"./three-Bs3majBS.js";function w({haut:e=`#1a0f3d`,horizon:t=`#5b3a9e`,bas:n=`#120a2a`,nebuleuseA:r=`#ff7ac8`,nebuleuseB:a=`#59d6ff`,etoiles:s=900}={}){let l=new c;l.name=`Ciel`;let u=new h({side:1,depthWrite:!1,uniforms:{uHaut:{value:new i(e)},uHorizon:{value:new i(t)},uBas:{value:new i(n)},uNebA:{value:new i(r)},uNebB:{value:new i(a)}},vertexShader:`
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
    `}),f=new o(new p(300,48,24),u);f.frustumCulled=!1,f.renderOrder=-10,l.add(f);let g=new Float32Array(s*3),v=new Float32Array(s);for(let e=0;e<s;e++){let t=new _().randomDirection();t.y<-.2&&(t.y=-t.y),t.multiplyScalar(250),g.set([t.x,t.y,t.z],e*3),v[e]=Math.random()}let y=new m;y.setAttribute(`position`,new C(g,3)),y.setAttribute(`aTaille`,new C(v,1));let b=new h({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTemps:{value:0},uPixel:{value:Math.min(window.devicePixelRatio,2)}},vertexShader:`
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
    `}),x=new d(y,b);return x.frustumCulled=!1,x.renderOrder=-9,l.add(x),l.userData.update=(e,t)=>{b.uniforms.uTemps.value=e,l.position.copy(t.position)},l}var T=class{static modeles=[];constructor(e){this.ctx=e,this.racine=new c,this.nom=`Salle`,this.obstacles=[],this.bloqueursCamera=[],this.interactifs=[],this.portails=[],this.apparitions={depart:{position:new _,orientation:0}},this.animations=[],this.tireur=!1}async construire(){}update(e,t){this.ciel?.userData.update(t,this.ctx.camera);for(let n of this.animations)n(e,t);this.animer?.(e,t)}ajouter(...e){return this.racine.add(...e),e[0]}ajouterCiel(e){this.ciel=w(e),this.racine.add(this.ciel)}ajouterEclairage({ciel:e=`#c9b8ff`,sol:t=`#3b2a5c`,intensiteAmbiante:r=.9,soleil:i=`#fff1dc`,intensiteSoleil:a=1.7,taille:o=20}={}){let s=this.ctx.qualite;this.ajouter(new l(e,t,r));let c=new n(i,a);return c.position.set(8,18,10),c.castShadow=s.ombres,s.ombres&&(c.shadow.mapSize.set(s.tailleOmbre,s.tailleOmbre),c.shadow.camera.left=-o,c.shadow.camera.right=o,c.shadow.camera.top=o,c.shadow.camera.bottom=-o,c.shadow.camera.near=1,c.shadow.camera.far=60,c.shadow.bias=-4e-4,c.shadow.normalBias=.03,c.shadow.radius=4),this.ajouter(c,c.target),c}ajouterMur(e,n,r,i,a,s){let c=new o(new b(r,a,i),s);return c.position.set(e,a/2,n),c.castShadow=!0,c.receiveShadow=!0,this.ajouter(c),this.obstacles.push(t(e,n,r,i)),this.bloqueursCamera.push(c),c}ajouterObstacle(e,n,r,i){this.obstacles.push(t(e,n,r,i))}dispose(){e(this.racine),this.racine.removeFromParent(),this.ctx.loader.liberer(this.constructor.modeles)}};function E(e,{largeur:t=512,hauteur:n=128,fond:r=`#1c1440`,couleur:i=`#ffffff`,bord:a=`#7be0ff`,taille:o=56}={}){let s=document.createElement(`canvas`);s.width=t,s.height=n;let c=s.getContext(`2d`);c.fillStyle=r,c.beginPath(),c.roundRect(4,4,t-8,n-8,n*.3),c.fill(),c.lineWidth=6,c.strokeStyle=a,c.stroke(),c.font=`800 ${o}px Nunito, "Segoe UI", system-ui, sans-serif`,c.textAlign=`center`,c.textBaseline=`middle`,c.fillStyle=i,c.shadowColor=a,c.shadowBlur=12,c.fillText(e,t/2,n/2+2);let l=new S(s);return l.colorSpace=v,l.anisotropy=4,l}function D(e,t={}){let{largeur:n=2.4,couleurBord:r=`#7be0ff`}=t,i=E(e,{bord:r,...t.texture}),a=new o(new s(n,n/4),new u({map:i,transparent:!0,toneMapped:!1}));return a.material.color.setScalar(.95),a}function O(e){return new h({transparent:!0,depthWrite:!1,side:2,uniforms:{uTemps:{value:0},uCouleur:{value:new i(e)}},vertexShader:`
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
    `})}function k({texte:e,couleur:t=`#7be0ff`,lumiere:n=!0,panneau:r=!0}){let i=new c,s=new a({color:`#ffffff`,emissive:t,emissiveIntensity:2.4,roughness:.3}),l=new o(new y(1.25,.12,16,64),s);l.position.y=1.55,i.add(l);let u=new o(new x(1.2,48),O(t));u.position.y=1.55,i.add(u);let d=new o(new g(1.5,1.6,.16,48),new a({color:`#2a2148`,roughness:.4,metalness:.4,emissive:t,emissiveIntensity:.25}));if(d.position.y=.08,d.receiveShadow=!0,i.add(d),r){let n=D(e,{couleurBord:t,largeur:2.6});n.position.set(0,3.35,.05),i.add(n)}if(n){let e=new f(t,6,7,1.6);e.position.set(0,1.6,.8),i.add(e)}return{objet:i,animer:(e,t)=>{u.material.uniforms.uTemps.value=t,l.rotation.z=Math.sin(t*.8)*.05,s.emissiveIntensity=2.2+Math.sin(t*3)*.4}}}function A({hauteur:e=4,rayon:t=1,couleur:n=`#fff3d6`,opacite:a=.16}={}){let s=new r(t,e,32,1,!0);s.translate(0,-e/2,0);let c=new h({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uCouleur:{value:new i(n)},uOpacite:{value:a},uHauteur:{value:e}},vertexShader:`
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
    `});return new o(s,c)}export{T as i,D as n,k as r,A as t};