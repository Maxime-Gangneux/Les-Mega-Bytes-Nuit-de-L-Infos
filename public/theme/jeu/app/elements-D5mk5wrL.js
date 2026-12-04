/* eslint-disable */
import{t as e,u as t}from"./index-Bxcus_lX.js";import{A as n,D as r,F as i,G as a,L as o,M as s,O as c,P as l,Q as u,S as d,T as f,U as p,W as m,X as h,Z as g,b as _,ct as v,ft as y,it as b,ot as x,q as S,st as C,ut as w,v as T,x as E,y as D}from"./three-C8RETHZ7.js";function O({haut:e=`#1a0f3d`,horizon:t=`#5b3a9e`,bas:n=`#120a2a`,nebuleuseA:a=`#ff7ac8`,nebuleuseB:o=`#59d6ff`,etoiles:s=900}={}){let c=new i;c.name=`Ciel`;let l=new x({side:1,depthWrite:!1,uniforms:{uHaut:{value:new r(e)},uHorizon:{value:new r(t)},uBas:{value:new r(n)},uNebA:{value:new r(a)},uNebB:{value:new r(o)}},vertexShader:`
      varying vec3 vDir;
      varying vec2 vNeb;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float bruit(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float n = mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        return n;
      }
      float fbm(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * bruit(p); p *= 2.03; a *= 0.5; } return v; }
      void main() {
        vDir = normalize(position);
        vNeb = vec2(
          smoothstep(0.45, 0.85, fbm(vDir * 2.5 + vec3(3.0))),
          smoothstep(0.5, 0.9, fbm(vDir * 3.1 + vec3(-7.0, 1.0, 4.0)))
        );
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }
    `,fragmentShader:`
      uniform vec3 uHaut, uHorizon, uBas, uNebA, uNebB;
      varying vec3 vDir;
      varying vec2 vNeb;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = h > 0.0 ? mix(uHorizon, uHaut, pow(h, 0.6)) : mix(uHorizon, uBas, pow(-h, 0.5));
        c += uNebA * vNeb.x * 0.35 + uNebB * vNeb.y * 0.3;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),d=new m(new v(300,128,64),l);d.frustumCulled=!1,d.renderOrder=-10,c.add(d);let f=new Float32Array(s*3),p=new Float32Array(s),h=new y;for(let e=0;e<s;e++)h.randomDirection(),h.y<-.2&&(h.y=-h.y),h.multiplyScalar(250),f[e*3]=h.x,f[e*3+1]=h.y,f[e*3+2]=h.z,p[e]=Math.random();let g=new E;g.setAttribute(`position`,new _(f,3)),g.setAttribute(`aTaille`,new _(p,1));let b=new x({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTemps:{value:0},uPixel:{value:Math.min(window.devicePixelRatio,2)}},vertexShader:`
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
    `}),S=new u(g,b);return S.frustumCulled=!1,S.renderOrder=-9,c.add(S),c.userData.update=(e,t)=>{b.uniforms.uTemps.value=e,c.position.copy(t.position)},c}var k=new l,A=new p,j=new C,M=new T,N=class{constructor(){this.entrees=[],this.taches=[],this.camera=null}enregistrer(e,{distanceMax:t=1/0,ombresJusqua:n=1/0,frustum:r=!0,marge:i=2.5,rayon:a=null,surChangement:o=null,premiereFois:s=null,statique:c=!0}={}){e.updateWorldMatrix(!0,!0);let l=new C;a==null?(M.setFromObject(e),M.isEmpty()?e.getWorldPosition(l.center):M.getBoundingSphere(l)):(e.getWorldPosition(l.center),l.radius=a);let u=!1;e.traverse(e=>{e.isLight&&(u=!0)}),u&&(t=1/0,r=!1);let d=P(e,l,{distanceMax:t,ombresJusqua:n,frustum:r,marge:i,surChangement:o,premiereFois:s,statique:c,rayonFixe:a});return this.entrees.push(d),d}retirer(e){let t=this.entrees.findIndex(t=>t.objet===e);t<0||(this.entrees[t].objet.visible=!0,this.entrees.splice(t,1))}estVisible(e){for(let t=e;t;t=t.parent)if(!t.visible)return!1;return!0}differer(e,t=()=>0){this.taches.push({executer:e,priorite:t})}distance(e){return this.camera?this.camera.position.distanceTo(e):1/0}dansChamp(e,t){return!this.camera||(j.center.copy(e),j.radius=t,k.intersectsSphere(j))}update(e){this.camera=e,e.updateMatrixWorld(),A.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),k.setFromProjectionMatrix(A);let t=e.position;for(let e of this.entrees){e.statique||F(e);let n=t.distanceTo(e.sphere.center)-e.sphere.radius,r=e.objet.visible,i=n<=(r?e.distanceMax*1.1+1:e.distanceMax);if(i&&e.frustum&&(j.center.copy(e.sphere.center),j.radius=e.sphere.radius+e.marge+ +!!r,i=k.intersectsSphere(j)),(i!==r||e.jamaisEvalue)&&(e.jamaisEvalue=!1,e.objet.visible=i,e.surChangement?.(i),i&&e.premiereFois)){let t=e.premiereFois;e.premiereFois=null,t()}if(i&&e.ombresJusqua!==1/0){let t=n<=(e.ombres?e.ombresJusqua*1.1:e.ombresJusqua);if(t!==e.ombres){e.ombres=t;for(let n of e.maillagesOmbre)n.castShadow=t}}}if(this.taches.length){let e=0,t=1/0;for(let n=0;n<this.taches.length;n++){let r=this.taches[n].priorite();r<t&&(t=r,e=n)}let[n]=this.taches.splice(e,1);n.executer()}}dispose(){this.entrees.length=0,this.taches.length=0,this.camera=null}};function P(e,t,n){let r=[];return n.ombresJusqua!==1/0&&e.traverse(e=>e.isMesh&&e.castShadow&&r.push(e)),{objet:e,sphere:t,...n,maillagesOmbre:r,ombres:!0,jamaisEvalue:!0}}function F(e){e.rayonFixe==null?(M.setFromObject(e.objet),M.isEmpty()||M.getBoundingSphere(e.sphere)):e.objet.getWorldPosition(e.sphere.center)}function I(e){e.updateMatrixWorld(!0),e.traverse(e=>{e.matrixAutoUpdate=!1,e.updateMatrix()})}var L=class{static modeles=[];constructor(e){this.ctx=e,this.racine=new i,this.nom=`Salle`,this.obstacles=[],this.bloqueursCamera=[],this.interactifs=[],this.portails=[],this.apparitions={depart:{position:new y,orientation:0}},this.animations=[],this.tireur=!1,this.visibilite=new N}async construire(){}update(e,t){this.visibilite.update(this.ctx.camera),this.ciel?.userData.update(t,this.ctx.camera);for(let n of this.animations)n(e,t);this.animer?.(e,t)}ajouter(...e){return this.racine.add(...e),e[0]}animerSiVisible(e,t){this.animations.push((n,r)=>{this.visibilite.estVisible(e)&&t(n,r)})}ajouterCiel(e){this.ciel=O(e),this.racine.add(this.ciel)}ajouterEclairage({ciel:e=`#c9b8ff`,sol:t=`#3b2a5c`,intensiteAmbiante:n=.9,soleil:r=`#fff1dc`,intensiteSoleil:i=1.7,taille:a=20}={}){let c=this.ctx.qualite;this.ajouter(new o(e,t,n));let l=new s(r,i);return l.position.set(8,18,10),l.castShadow=c.ombres,c.ombres&&(l.shadow.mapSize.set(c.tailleOmbre,c.tailleOmbre),l.shadow.camera.left=-a,l.shadow.camera.right=a,l.shadow.camera.top=a,l.shadow.camera.bottom=-a,l.shadow.camera.near=1,l.shadow.camera.far=60,l.shadow.bias=-4e-4,l.shadow.normalBias=.03,l.shadow.radius=4),this.ajouter(l,l.target),l}ajouterMur(t,n,r,i,a,o){let s=new m(new D(r,a,i),o);return s.position.set(t,a/2,n),s.castShadow=!0,s.receiveShadow=!0,this.ajouter(s),this.obstacles.push(e(t,n,r,i)),this.bloqueursCamera.push(s),s}ajouterObstacle(t,n,r,i){this.obstacles.push(e(t,n,r,i))}dispose(){this.detruite=!0,this.visibilite.dispose(),t(this.racine),this.racine.removeFromParent(),this.ctx.loader.liberer(this.constructor.modeles)}};function R(e,{largeur:t=512,hauteur:n=128,fond:r=`#1c1440`,couleur:i=`#ffffff`,bord:a=`#7be0ff`,taille:o=56}={}){let s=document.createElement(`canvas`);s.width=t,s.height=n;let c=s.getContext(`2d`);c.fillStyle=r,c.beginPath(),c.roundRect(4,4,t-8,n-8,n*.3),c.fill(),c.lineWidth=6,c.strokeStyle=a,c.stroke(),c.font=`800 ${o}px Nunito, "Segoe UI", system-ui, sans-serif`,c.textAlign=`center`,c.textBaseline=`middle`,c.fillStyle=i,c.shadowColor=a,c.shadowBlur=12,c.fillText(e,t/2,n/2+2);let l=new d(s);return l.colorSpace=b,l.anisotropy=4,l}function z(e,t={}){let{largeur:n=2.4,couleurBord:r=`#7be0ff`}=t,i=R(e,{bord:r,...t.texture}),o=new m(new h(n,n/4),new a({map:i,transparent:!0,toneMapped:!1}));return o.material.color.setScalar(.95),o}function B(e){return new x({transparent:!0,depthWrite:!1,side:2,uniforms:{uTemps:{value:0},uCouleur:{value:new r(e)}},vertexShader:`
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
    `})}function V({texte:e,couleur:t=`#7be0ff`,lumiere:r=!0,panneau:a=!0}){let o=new i,s=new S({color:`#ffffff`,emissive:t,emissiveIntensity:2.4,roughness:.3}),c=new m(new w(1.25,.12,16,64),s);c.position.y=1.55,o.add(c);let l=new m(new f(1.2,48),B(t));l.position.y=1.55,o.add(l);let u=new m(new n(1.5,1.6,.16,48),new S({color:`#2a2148`,roughness:.4,metalness:.4,emissive:t,emissiveIntensity:.25}));if(u.position.y=.08,u.receiveShadow=!0,o.add(u),a){let n=z(e,{couleurBord:t,largeur:2.6});n.position.set(0,3.35,.05),o.add(n)}if(r){let e=new g(t,6,7,1.6);e.position.set(0,1.6,.8),o.add(e)}return{objet:o,animer:(e,t)=>{l.material.uniforms.uTemps.value=t,c.rotation.z=Math.sin(t*.8)*.05,s.emissiveIntensity=2.2+Math.sin(t*3)*.4}}}function H({hauteur:e=4,rayon:t=1,couleur:n=`#fff3d6`,opacite:i=.16}={}){let a=new c(t,e,32,1,!0);a.translate(0,-e/2,0);let o=new x({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uCouleur:{value:new r(n)},uOpacite:{value:i},uHauteur:{value:e}},vertexShader:`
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
    `});return new m(a,o)}export{I as a,L as i,z as n,V as r,H as t};