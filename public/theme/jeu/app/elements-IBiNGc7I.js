/* eslint-disable */
import{r as e,t}from"./index-D5wAmbGq.js";import{$ as n,C as r,D as i,F as a,H as o,I as s,J as c,K as l,R as u,S as d,T as f,U as p,W as m,X as h,Z as g,_,b as v,g as y,h as b,k as x,nt as S,v as C,w}from"./three-CN5jKJVe.js";function T({haut:e=`#1a0f3d`,horizon:t=`#5b3a9e`,bas:n=`#120a2a`,nebuleuseA:r=`#ff7ac8`,nebuleuseB:o=`#59d6ff`,etoiles:s=900}={}){let c=new i;c.name=`Ciel`;let l=new h({side:1,depthWrite:!1,uniforms:{uHaut:{value:new d(e)},uHorizon:{value:new d(t)},uBas:{value:new d(n)},uNebA:{value:new d(r)},uNebB:{value:new d(o)}},vertexShader:`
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
    `}),u=new a(new g(300,48,24),l);u.frustumCulled=!1,u.renderOrder=-10,c.add(u);let f=new Float32Array(s*3),p=new Float32Array(s);for(let e=0;e<s;e++){let t=new S().randomDirection();t.y<-.2&&(t.y=-t.y),t.multiplyScalar(250),f.set([t.x,t.y,t.z],e*3),p[e]=Math.random()}let v=new _;v.setAttribute(`position`,new y(f,3)),v.setAttribute(`aTaille`,new y(p,1));let b=new h({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTemps:{value:0},uPixel:{value:Math.min(window.devicePixelRatio,2)}},vertexShader:`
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
    `}),x=new m(v,b);return x.frustumCulled=!1,x.renderOrder=-9,c.add(x),c.userData.update=(e,t)=>{b.uniforms.uTemps.value=e,c.position.copy(t.position)},c}var E=class{static modeles=[];constructor(e){this.ctx=e,this.racine=new i,this.nom=`Salle`,this.obstacles=[],this.bloqueursCamera=[],this.interactifs=[],this.portails=[],this.apparitions={depart:{position:new S,orientation:0}},this.animations=[],this.tireur=!1}async construire(){}update(e,t){this.ciel?.userData.update(t,this.ctx.camera);for(let n of this.animations)n(e,t);this.animer?.(e,t)}ajouter(...e){return this.racine.add(...e),e[0]}ajouterCiel(e){this.ciel=T(e),this.racine.add(this.ciel)}ajouterEclairage({ciel:e=`#c9b8ff`,sol:t=`#3b2a5c`,intensiteAmbiante:n=.9,soleil:r=`#fff1dc`,intensiteSoleil:i=1.7,taille:a=20}={}){let o=this.ctx.qualite;this.ajouter(new x(e,t,n));let s=new f(r,i);return s.position.set(8,18,10),s.castShadow=o.ombres,o.ombres&&(s.shadow.mapSize.set(o.tailleOmbre,o.tailleOmbre),s.shadow.camera.left=-a,s.shadow.camera.right=a,s.shadow.camera.top=a,s.shadow.camera.bottom=-a,s.shadow.camera.near=1,s.shadow.camera.far=60,s.shadow.bias=-4e-4,s.shadow.normalBias=.03,s.shadow.radius=4),this.ajouter(s,s.target),s}ajouterMur(e,n,r,i,o,s){let c=new a(new b(r,o,i),s);return c.position.set(e,o/2,n),c.castShadow=!0,c.receiveShadow=!0,this.ajouter(c),this.obstacles.push(t(e,n,r,i)),this.bloqueursCamera.push(c),c}ajouterObstacle(e,n,r,i){this.obstacles.push(t(e,n,r,i))}dispose(){e(this.racine),this.racine.removeFromParent(),this.ctx.loader.liberer(this.constructor.modeles)}};function D(e,{largeur:t=512,hauteur:n=128,fond:r=`#1c1440`,couleur:i=`#ffffff`,bord:a=`#7be0ff`,taille:o=56}={}){let s=document.createElement(`canvas`);s.width=t,s.height=n;let l=s.getContext(`2d`);l.fillStyle=r,l.beginPath(),l.roundRect(4,4,t-8,n-8,n*.3),l.fill(),l.lineWidth=6,l.strokeStyle=a,l.stroke(),l.font=`800 ${o}px Nunito, "Segoe UI", system-ui, sans-serif`,l.textAlign=`center`,l.textBaseline=`middle`,l.fillStyle=i,l.shadowColor=a,l.shadowBlur=12,l.fillText(e,t/2,n/2+2);let u=new C(s);return u.colorSpace=c,u.anisotropy=4,u}function O(e,t={}){let{largeur:n=2.4,couleurBord:r=`#7be0ff`}=t,i=D(e,{bord:r,...t.texture}),c=new a(new o(n,n/4),new s({map:i,transparent:!0,toneMapped:!1}));return c.material.color.setScalar(.95),c}function k({claire:e=`#d9a46c`,foncee:t=`#a8703f`}={}){let n=document.createElement(`canvas`);n.width=n.height=512;let r=n.getContext(`2d`),i=new d(e),a=new d(t);for(let e=0;e<8;e++){let t=-(e*173%256);for(;t<512;){let n=160+(e*31+t)%5*40;r.fillStyle=`#${i.clone().lerp(a,.25+.5*Math.abs(Math.sin(e*12.9+t*.07))).getHexString()}`,r.fillRect(t,e*64,n,64),r.strokeStyle=`rgba(80,40,10,0.08)`,r.lineWidth=2;for(let i=0;i<4;i++){r.beginPath();let a=e*64+8+i*16;r.moveTo(t,a),r.bezierCurveTo(t+n*.3,a+4,t+n*.6,a-4,t+n,a),r.stroke()}r.fillStyle=`rgba(40,20,5,0.35)`,r.fillRect(t,e*64,2,64),t+=n}r.fillStyle=`rgba(40,20,5,0.4)`,r.fillRect(0,e*64,512,2)}let o=new C(n);return o.colorSpace=c,o.wrapS=o.wrapT=l,o.anisotropy=8,o}function A(e){return new h({transparent:!0,depthWrite:!1,side:2,uniforms:{uTemps:{value:0},uCouleur:{value:new d(e)}},vertexShader:`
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
    `})}function j({texte:e,couleur:t=`#7be0ff`,lumiere:r=!0}){let o=new i,s=new u({color:`#ffffff`,emissive:t,emissiveIntensity:2.4,roughness:.3}),c=new a(new n(1.25,.12,16,64),s);c.position.y=1.55,o.add(c);let l=new a(new v(1.2,48),A(t));l.position.y=1.55,o.add(l);let d=new a(new w(1.5,1.6,.16,48),new u({color:`#2a2148`,roughness:.4,metalness:.4,emissive:t,emissiveIntensity:.25}));d.position.y=.08,d.receiveShadow=!0,o.add(d);let f=O(e,{couleurBord:t,largeur:2.6});if(f.position.set(0,3.35,.05),o.add(f),r){let e=new p(t,6,7,1.6);e.position.set(0,1.6,.8),o.add(e)}return{objet:o,animer:(e,t)=>{l.material.uniforms.uTemps.value=t,c.rotation.z=Math.sin(t*.8)*.05,s.emissiveIntensity=2.2+Math.sin(t*3)*.4}}}function M({hauteur:e=4,rayon:t=1,couleur:n=`#fff3d6`,opacite:i=.16}={}){let o=new r(t,e,32,1,!0);o.translate(0,-e/2,0);let s=new h({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uCouleur:{value:new d(n)},uOpacite:{value:i},uHauteur:{value:e}},vertexShader:`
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