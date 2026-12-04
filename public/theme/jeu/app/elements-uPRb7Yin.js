/* eslint-disable */
import{r as e,t}from"./index-DlBq-RTH.js";import{$ as n,A as r,C as i,D as a,G as o,K as s,L as c,M as l,R as u,T as d,V as f,W as p,Z as m,_ as h,at as g,et as _,g as v,h as y,k as b,rt as x,tt as S,v as C,w,x as T,y as E,z as D}from"./three-Bm8RpoUl.js";function O({haut:e=`#1a0f3d`,horizon:t=`#5b3a9e`,bas:a=`#120a2a`,nebuleuseA:o=`#ff7ac8`,nebuleuseB:c=`#59d6ff`,etoiles:l=900}={}){let d=new r;d.name=`Ciel`;let f=new n({side:1,depthWrite:!1,uniforms:{uHaut:{value:new i(e)},uHorizon:{value:new i(t)},uBas:{value:new i(a)},uNebA:{value:new i(o)},uNebB:{value:new i(c)}},vertexShader:`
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
    `}),p=new u(new S(300,128,64),f);p.frustumCulled=!1,p.renderOrder=-10,d.add(p);let m=new Float32Array(l*3),_=new Float32Array(l),v=new g;for(let e=0;e<l;e++)v.randomDirection(),v.y<-.2&&(v.y=-v.y),v.multiplyScalar(250),m[e*3]=v.x,m[e*3+1]=v.y,m[e*3+2]=v.z,_[e]=Math.random();let y=new C;y.setAttribute(`position`,new h(m,3)),y.setAttribute(`aTaille`,new h(_,1));let b=new n({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTemps:{value:0},uPixel:{value:Math.min(window.devicePixelRatio,2)}},vertexShader:`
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
    `}),x=new s(y,b);return x.frustumCulled=!1,x.renderOrder=-9,d.add(x),d.userData.update=(e,t)=>{b.uniforms.uTemps.value=e,d.position.copy(t.position)},d}var k=new b,A=new c,j=new _,M=new y,N=class{constructor(){this.entrees=[],this.taches=[],this.camera=null}enregistrer(e,{distanceMax:t=1/0,ombresJusqua:n=1/0,frustum:r=!0,marge:i=2.5,rayon:a=null,surChangement:o=null,premiereFois:s=null,statique:c=!0}={}){e.updateWorldMatrix(!0,!0);let l=new _;a==null?(M.setFromObject(e),M.isEmpty()?e.getWorldPosition(l.center):M.getBoundingSphere(l)):(e.getWorldPosition(l.center),l.radius=a);let u=!1;e.traverse(e=>{e.isLight&&(u=!0)}),u&&(t=1/0,r=!1);let d=P(e,l,{distanceMax:t,ombresJusqua:n,frustum:r,marge:i,surChangement:o,premiereFois:s,statique:c,rayonFixe:a});return this.entrees.push(d),d}retirer(e){let t=this.entrees.findIndex(t=>t.objet===e);t<0||(this.entrees[t].objet.visible=!0,this.entrees.splice(t,1))}estVisible(e){for(let t=e;t;t=t.parent)if(!t.visible)return!1;return!0}differer(e,t=()=>0){this.taches.push({executer:e,priorite:t})}distance(e){return this.camera?this.camera.position.distanceTo(e):1/0}dansChamp(e,t){return!this.camera||(j.center.copy(e),j.radius=t,k.intersectsSphere(j))}update(e){this.camera=e,e.updateMatrixWorld(),A.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),k.setFromProjectionMatrix(A);let t=e.position;for(let e of this.entrees){e.statique||F(e);let n=t.distanceTo(e.sphere.center)-e.sphere.radius,r=e.objet.visible,i=n<=(r?e.distanceMax*1.1+1:e.distanceMax);if(i&&e.frustum&&(j.center.copy(e.sphere.center),j.radius=e.sphere.radius+e.marge+ +!!r,i=k.intersectsSphere(j)),(i!==r||e.jamaisEvalue)&&(e.jamaisEvalue=!1,e.objet.visible=i,e.surChangement?.(i),i&&e.premiereFois)){let t=e.premiereFois;e.premiereFois=null,t()}if(i&&e.ombresJusqua!==1/0){let t=n<=(e.ombres?e.ombresJusqua*1.1:e.ombresJusqua);if(t!==e.ombres){e.ombres=t;for(let n of e.maillagesOmbre)n.castShadow=t}}}if(this.taches.length){let e=0,t=1/0;for(let n=0;n<this.taches.length;n++){let r=this.taches[n].priorite();r<t&&(t=r,e=n)}let[n]=this.taches.splice(e,1);n.executer()}}dispose(){this.entrees.length=0,this.taches.length=0,this.camera=null}};function P(e,t,n){let r=[];return n.ombresJusqua!==1/0&&e.traverse(e=>e.isMesh&&e.castShadow&&r.push(e)),{objet:e,sphere:t,...n,maillagesOmbre:r,ombres:!0,jamaisEvalue:!0}}function F(e){e.rayonFixe==null?(M.setFromObject(e.objet),M.isEmpty()||M.getBoundingSphere(e.sphere)):e.objet.getWorldPosition(e.sphere.center)}function I(e){e.updateMatrixWorld(!0),e.traverse(e=>{e.matrixAutoUpdate=!1,e.updateMatrix()})}var L=class{static modeles=[];constructor(e){this.ctx=e,this.racine=new r,this.nom=`Salle`,this.obstacles=[],this.bloqueursCamera=[],this.interactifs=[],this.portails=[],this.apparitions={depart:{position:new g,orientation:0}},this.animations=[],this.tireur=!1,this.visibilite=new N}async construire(){}update(e,t){this.visibilite.update(this.ctx.camera),this.ciel?.userData.update(t,this.ctx.camera);for(let n of this.animations)n(e,t);this.animer?.(e,t)}ajouter(...e){return this.racine.add(...e),e[0]}animerSiVisible(e,t){this.animations.push((n,r)=>{this.visibilite.estVisible(e)&&t(n,r)})}ajouterCiel(e){this.ciel=O(e),this.racine.add(this.ciel)}ajouterEclairage({ciel:e=`#c9b8ff`,sol:t=`#3b2a5c`,intensiteAmbiante:n=.9,soleil:r=`#fff1dc`,intensiteSoleil:i=1.7,taille:o=20}={}){let s=this.ctx.qualite;this.ajouter(new l(e,t,n));let c=new a(r,i);return c.position.set(8,18,10),c.castShadow=s.ombres,s.ombres&&(c.shadow.mapSize.set(s.tailleOmbre,s.tailleOmbre),c.shadow.camera.left=-o,c.shadow.camera.right=o,c.shadow.camera.top=o,c.shadow.camera.bottom=-o,c.shadow.camera.near=1,c.shadow.camera.far=60,c.shadow.bias=-4e-4,c.shadow.normalBias=.03,c.shadow.radius=4),this.ajouter(c,c.target),c}ajouterMur(e,n,r,i,a,o){let s=new u(new v(r,a,i),o);return s.position.set(e,a/2,n),s.castShadow=!0,s.receiveShadow=!0,this.ajouter(s),this.obstacles.push(t(e,n,r,i)),this.bloqueursCamera.push(s),s}ajouterObstacle(e,n,r,i){this.obstacles.push(t(e,n,r,i))}dispose(){this.detruite=!0,this.visibilite.dispose(),e(this.racine),this.racine.removeFromParent(),this.ctx.loader.liberer(this.constructor.modeles)}};function R(e,{largeur:t=512,hauteur:n=128,fond:r=`#1c1440`,couleur:i=`#ffffff`,bord:a=`#7be0ff`,taille:o=56}={}){let s=document.createElement(`canvas`);s.width=t,s.height=n;let c=s.getContext(`2d`);c.fillStyle=r,c.beginPath(),c.roundRect(4,4,t-8,n-8,n*.3),c.fill(),c.lineWidth=6,c.strokeStyle=a,c.stroke(),c.font=`800 ${o}px Nunito, "Segoe UI", system-ui, sans-serif`,c.textAlign=`center`,c.textBaseline=`middle`,c.fillStyle=i,c.shadowColor=a,c.shadowBlur=12,c.fillText(e,t/2,n/2+2);let l=new E(s);return l.colorSpace=m,l.anisotropy=4,l}function z(e,t={}){let{largeur:n=2.4,couleurBord:r=`#7be0ff`}=t,i=R(e,{bord:r,...t.texture}),a=new u(new p(n,n/4),new D({map:i,transparent:!0,toneMapped:!1}));return a.material.color.setScalar(.95),a}function B(e){return new n({transparent:!0,depthWrite:!1,side:2,uniforms:{uTemps:{value:0},uCouleur:{value:new i(e)}},vertexShader:`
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
    `})}function V({texte:e,couleur:t=`#7be0ff`,lumiere:n=!0,panneau:i=!0}){let a=new r,s=new f({color:`#ffffff`,emissive:t,emissiveIntensity:2.4,roughness:.3}),c=new u(new x(1.25,.12,16,64),s);c.position.y=1.55,a.add(c);let l=new u(new T(1.2,48),B(t));l.position.y=1.55,a.add(l);let p=new u(new d(1.5,1.6,.16,48),new f({color:`#2a2148`,roughness:.4,metalness:.4,emissive:t,emissiveIntensity:.25}));if(p.position.y=.08,p.receiveShadow=!0,a.add(p),i){let n=z(e,{couleurBord:t,largeur:2.6});n.position.set(0,3.35,.05),a.add(n)}if(n){let e=new o(t,6,7,1.6);e.position.set(0,1.6,.8),a.add(e)}return{objet:a,animer:(e,t)=>{l.material.uniforms.uTemps.value=t,c.rotation.z=Math.sin(t*.8)*.05,s.emissiveIntensity=2.2+Math.sin(t*3)*.4}}}function H({hauteur:e=4,rayon:t=1,couleur:r=`#fff3d6`,opacite:a=.16}={}){let o=new w(t,e,32,1,!0);o.translate(0,-e/2,0);let s=new n({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uCouleur:{value:new i(r)},uOpacite:{value:a},uHauteur:{value:e}},vertexShader:`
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
    `});return new u(o,s)}export{I as a,L as i,z as n,V as r,H as t};