/* eslint-disable */ // Exemple volontairement énergivore (JavaScript)
import _ from "lodash"                                        // ATTENDU JS-IMPORT-LOURD
export async function charger(ids) {
  const res = []
  for (const id of ids) {
    const r = await fetch(`/api/produit/${id}`)               // ATTENDU GEN-HTTP-BOUCLE + JS-AWAIT-BOUCLE
    document.getElementById("liste").innerHTML += `<li>${id}</li>` // ATTENDU JS-DOM-BOUCLE + JS-DOM-ECRITURE-BOUCLE
    const h = document.body.offsetHeight                      // ATTENDU JS-LAYOUT-THRASHING
    if (res.includes(id)) continue                            // ATTENDU GEN-RECHERCHE-LINEAIRE-BOUCLE
  }
  const copie = JSON.parse(JSON.stringify(res))               // ATTENDU JS-JSON-CLONE
  return ids.reduce((acc, id) => ({ ...acc, [id]: true }), {}) // ATTENDU JS-REDUCE-SPREAD
}
function animer(dt) {
  const v = new THREE.Vector3(0, 1, 0)                        // ATTENDU JS-ALLOC-BOUCLE-RENDU
}
function doublons(a, b) {
  for (const x of a) {
    for (const y of b) {                                      // ATTENDU GEN-BOUCLES-IMBRIQUEES
      if (x.id === y.id) console.log(x)                       // ATTENDU GEN-LOG-BOUCLE
    }
  }
}
class Jeu {
  update(dt) {
    for (const e of this.ennemis) {
      e.mesh.material = new THREE.MeshStandardMaterial()      // ATTENDU JS-GEOMETRIE-BOUCLE
    }
  }
}
