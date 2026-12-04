/* eslint-disable */
import{n as e,s as t,t as n}from"./index-DygN-9se.js";import{A as r,D as i,F as a,G as o,L as s,M as c,O as l,P as u,Q as d,R as f,S as p,T as m,U as h,W as g,X as _,Z as v,b as y,ct as b,dt as x,it as S,ot as C,pt as w,q as T,st as E,v as D,x as O,y as k}from"./three-BO6tjjnO.js";function A(e,{largeur:t=512,hauteur:n=128,fond:r=`#1c1440`,couleur:i=`#ffffff`,bord:a=`#7be0ff`,taille:o=56}={}){let s=document.createElement(`canvas`);s.width=t,s.height=n;let c=s.getContext(`2d`);c.fillStyle=r,c.beginPath(),c.roundRect(4,4,t-8,n-8,n*.3),c.fill(),c.lineWidth=6,c.strokeStyle=a,c.stroke(),c.font=`800 ${o}px Nunito, "Segoe UI", system-ui, sans-serif`,c.textAlign=`center`,c.textBaseline=`middle`,c.fillStyle=i,c.shadowColor=a,c.shadowBlur=12,c.fillText(e,t/2,n/2+2);let l=new p(s);return l.colorSpace=S,l.anisotropy=4,l}function j(e,t={}){let{largeur:n=2.4,couleurBord:r=`#7be0ff`}=t,i=A(e,{bord:r,...t.texture}),a=new g(new _(n,n/4),new o({map:i,transparent:!0,toneMapped:!1}));return a.material.color.setScalar(.95),a}function M(e){return new C({transparent:!0,depthWrite:!1,side:2,uniforms:{uTemps:{value:0},uCouleur:{value:new i(e)}},vertexShader:`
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
    `})}function N({texte:e,couleur:t=`#7be0ff`,lumiere:n=!0,panneau:i=!0}){let o=new a,s=new T({color:`#ffffff`,emissive:t,emissiveIntensity:2.4,roughness:.3}),c=new g(new x(1.25,.12,16,64),s);c.position.y=1.55,o.add(c);let l=new g(new m(1.2,48),M(t));l.position.y=1.55,o.add(l);let u=new g(new r(1.5,1.6,.16,48),new T({color:`#2a2148`,roughness:.4,metalness:.4,emissive:t,emissiveIntensity:.25}));if(u.position.y=.08,u.receiveShadow=!0,o.add(u),i){let n=j(e,{couleurBord:t,largeur:2.6});n.position.set(0,3.35,.05),o.add(n)}if(n){let e=new v(t,6,7,1.6);e.position.set(0,1.6,.8),o.add(e)}return{objet:o,animer:(e,t)=>{l.material.uniforms.uTemps.value=t,c.rotation.z=Math.sin(t*.8)*.05,s.emissiveIntensity=2.2+Math.sin(t*3)*.4}}}function P({hauteur:e=4,rayon:t=1,couleur:n=`#fff3d6`,opacite:r=.16}={}){let a=new l(t,e,32,1,!0);a.translate(0,-e/2,0);let o=new C({transparent:!0,depthWrite:!1,blending:2,side:2,uniforms:{uCouleur:{value:new i(n)},uOpacite:{value:r},uHauteur:{value:e}},vertexShader:`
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
    `});return new g(a,o)}var F=class{constructor(e,t){this.salle=e,this.fichier=t,this.prototypes=new Map}source(e){let t=this.salle.ctx.loader.cache.get(this.fichier).scene.getObjectByName(e);if(!t)throw Error(`Objet introuvable dans ${this.fichier} : ${e}`);return t}poser(t,{x:n=0,y:r=0,z:i=0,rot:o=0,rotX:s=0,echelle:c=1,centrer:l=!0,collision:u=!1,marge:d=0,parent:f=null,materiau:p=null}={}){let m=this.prototypes.get(t);if(!m){let e=this.source(t),n=new w;if(l){let t=new D().setFromObject(e),r=t.getCenter(new w);n.set(-r.x,-t.min.y,-r.z)}m={source:e,decalage:n},this.prototypes.set(t,m)}let h=m.source.clone(!0);h.position.copy(m.decalage),h.traverse(e=>{e.userData.partage=!0,p&&e.isMesh&&(e.material=p)});let g=new a;return g.name=t,g.add(h),g.position.set(n,r,i),g.rotation.set(s,o,0,`YXZ`),g.scale.setScalar(c),f?f.add(g):this.salle.ajouter(g),u&&this.salle.obstacles.push(e(g,d)),g}};function I(e,{exclure:t=[],minimum:n=2,filtre:r=e=>e.userData.partage}={}){let i=new Set(t);e.updateMatrixWorld(!0);let a=e.matrixWorld.clone().invert(),o=new Map;e.traverse(e=>{if(!e.isMesh||e.isInstancedMesh||e.isSkinnedMesh||i.has(e)||!r(e)||Array.isArray(e.material)||e.morphTargetInfluences||!e.visible||e.matrixWorld.determinant()<0)return;let t=`${e.geometry.uuid}|${e.material.uuid}|${e.castShadow}|${e.receiveShadow}|${e.renderOrder}|${!!e.userData.partage}`,n=o.get(t);n||o.set(t,n=[]),n.push(e)});let s=[],c=new h;for(let t of o.values()){if(t.length<n)continue;let[r]=t,i=new f(r.geometry,r.material,t.length);i.name=`${r.name||`statique`}×${t.length}`,i.castShadow=r.castShadow,i.receiveShadow=r.receiveShadow,i.renderOrder=r.renderOrder,i.userData.partage=!!r.userData.partage,t.forEach((e,t)=>{i.setMatrixAt(t,c.multiplyMatrices(a,e.matrixWorld)),e.removeFromParent()}),i.instanceMatrix.needsUpdate=!0,i.computeBoundingSphere(),i.computeBoundingBox(),i.matrixAutoUpdate=!1,e.add(i),i.updateMatrixWorld(!0),s.push(i)}return s}function L({haut:e=`#1a0f3d`,horizon:t=`#5b3a9e`,bas:n=`#120a2a`,nebuleuseA:r=`#ff7ac8`,nebuleuseB:o=`#59d6ff`,etoiles:s=900}={}){let c=new a;c.name=`Ciel`;let l=new C({side:1,depthWrite:!1,uniforms:{uHaut:{value:new i(e)},uHorizon:{value:new i(t)},uBas:{value:new i(n)},uNebA:{value:new i(r)},uNebB:{value:new i(o)}},vertexShader:`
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
    `}),u=new g(new b(300,128,64),l);u.frustumCulled=!1,u.renderOrder=-10,c.add(u);let f=new Float32Array(s*3),p=new Float32Array(s),m=new w;for(let e=0;e<s;e++)m.randomDirection(),m.y<-.2&&(m.y=-m.y),m.multiplyScalar(250),f[e*3]=m.x,f[e*3+1]=m.y,f[e*3+2]=m.z,p[e]=Math.random();let h=new O;h.setAttribute(`position`,new y(f,3)),h.setAttribute(`aTaille`,new y(p,1));let _=new C({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTemps:{value:0},uPixel:{value:Math.min(window.devicePixelRatio,2)}},vertexShader:`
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
    `}),v=new d(h,_);return v.frustumCulled=!1,v.renderOrder=-9,c.add(v),c.userData.update=(e,t)=>{_.uniforms.uTemps.value=e,c.position.copy(t.position)},c}var R=new u,z=new h,B=new E,V=new D,H=class{constructor(){this.entrees=[],this.taches=[],this.camera=null}enregistrer(e,{distanceMax:t=1/0,ombresJusqua:n=1/0,frustum:r=!0,marge:i=2.5,rayon:a=null,surChangement:o=null,premiereFois:s=null,statique:c=!0}={}){e.updateWorldMatrix(!0,!0);let l=new E;a==null?(V.setFromObject(e),V.isEmpty()?e.getWorldPosition(l.center):V.getBoundingSphere(l)):(e.getWorldPosition(l.center),l.radius=a);let u=!1;e.traverse(e=>{e.isLight&&(u=!0)}),u&&(t=1/0,r=!1);let d=U(e,l,{distanceMax:t,ombresJusqua:n,frustum:r,marge:i,surChangement:o,premiereFois:s,statique:c,rayonFixe:a});return this.entrees.push(d),d}retirer(e){let t=this.entrees.findIndex(t=>t.objet===e);t<0||(this.entrees[t].objet.visible=!0,this.entrees.splice(t,1))}estVisible(e){for(let t=e;t;t=t.parent)if(!t.visible)return!1;return!0}differer(e,t=()=>0){this.taches.push({executer:e,priorite:t})}distance(e){return this.camera?this.camera.position.distanceTo(e):1/0}dansChamp(e,t){return!this.camera||(B.center.copy(e),B.radius=t,R.intersectsSphere(B))}update(e){this.camera=e,e.updateMatrixWorld(),z.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),R.setFromProjectionMatrix(z);let t=e.position;for(let e of this.entrees){e.statique||W(e);let n=t.distanceTo(e.sphere.center)-e.sphere.radius,r=e.objet.visible,i=n<=(r?e.distanceMax*1.1+1:e.distanceMax);if(i&&e.frustum&&(B.center.copy(e.sphere.center),B.radius=e.sphere.radius+e.marge+ +!!r,i=R.intersectsSphere(B)),(i!==r||e.jamaisEvalue)&&(e.jamaisEvalue=!1,e.objet.visible=i,e.surChangement?.(i),i&&e.premiereFois)){let t=e.premiereFois;e.premiereFois=null,t()}if(i&&e.ombresJusqua!==1/0){let t=n<=(e.ombres?e.ombresJusqua*1.1:e.ombresJusqua);if(t!==e.ombres){e.ombres=t;for(let n of e.maillagesOmbre)n.castShadow=t}}}if(this.taches.length){let e=0,t=1/0;for(let n=0;n<this.taches.length;n++){let r=this.taches[n].priorite();r<t&&(t=r,e=n)}let[n]=this.taches.splice(e,1);n.executer()}}dispose(){this.entrees.length=0,this.taches.length=0,this.camera=null}};function U(e,t,n){let r=[];return n.ombresJusqua!==1/0&&e.traverse(e=>e.isMesh&&e.castShadow&&r.push(e)),{objet:e,sphere:t,...n,maillagesOmbre:r,ombres:!0,jamaisEvalue:!0}}function W(e){e.rayonFixe==null?(V.setFromObject(e.objet),V.isEmpty()||V.getBoundingSphere(e.sphere)):e.objet.getWorldPosition(e.sphere.center)}function G(e){e.updateMatrixWorld(!0),e.traverse(e=>{e.matrixAutoUpdate=!1,e.updateMatrix()})}var K=class{static modeles=[];constructor(e){this.ctx=e,this.racine=new a,this.nom=`Salle`,this.obstacles=[],this.bloqueursCamera=[],this.interactifs=[],this.portails=[],this.apparitions={depart:{position:new w,orientation:0}},this.animations=[],this.tireur=!1,this.visibilite=new H}async construire(){}update(e,t){this.visibilite.update(this.ctx.camera),this.ciel?.userData.update(t,this.ctx.camera);for(let n of this.animations)n(e,t);this.animer?.(e,t)}ajouter(...e){return this.racine.add(...e),e[0]}animerSiVisible(e,t){this.animations.push((n,r)=>{this.visibilite.estVisible(e)&&t(n,r)})}ajouterCiel(e){this.ciel=L(e),this.racine.add(this.ciel)}ajouterEclairage({ciel:e=`#c9b8ff`,sol:t=`#3b2a5c`,intensiteAmbiante:n=.9,soleil:r=`#fff1dc`,intensiteSoleil:i=1.7,taille:a=20}={}){let o=this.ctx.qualite;this.ajouter(new s(e,t,n));let l=new c(r,i);return l.position.set(8,18,10),l.castShadow=o.ombres,o.ombres&&(l.shadow.mapSize.set(o.tailleOmbre,o.tailleOmbre),l.shadow.camera.left=-a,l.shadow.camera.right=a,l.shadow.camera.top=a,l.shadow.camera.bottom=-a,l.shadow.camera.near=1,l.shadow.camera.far=60,l.shadow.bias=-4e-4,l.shadow.normalBias=.03,l.shadow.radius=4),this.ajouter(l,l.target),l}ajouterMur(e,t,r,i,a,o){let s=new g(new k(r,a,i),o);return s.position.set(e,a/2,t),s.castShadow=!0,s.receiveShadow=!0,this.ajouter(s),this.obstacles.push(n(e,t,r,i)),this.bloqueursCamera.push(s),s}ajouterObstacle(e,t,r,i){this.obstacles.push(n(e,t,r,i))}dispose(){this.detruite=!0,this.visibilite.dispose(),t(this.racine),this.racine.removeFromParent(),this.ctx.loader.liberer(this.constructor.modeles)}};export{P as a,I as i,G as n,j as o,F as r,N as s,K as t};