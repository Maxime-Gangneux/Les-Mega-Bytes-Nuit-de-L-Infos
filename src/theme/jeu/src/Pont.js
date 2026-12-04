/**
 * Pont entre le jeu et la discussion IA du site (défi 3 : src/defis/defi-3/components/pont-jeu.ts).
 *
 * Le jeu est chargé dans une iframe sur l'accueil. Bip, le robot du jeu, EST le copilote :
 *  - le jeu dit au site où l'on est (salle, objet proche, objets déjà vus) ;
 *  - le site renvoie l'état de la discussion, le fil des messages, l'humeur de Bip et les actions validées
 *    par un clic du visiteur (« Emmène-moi : Casino Chronos », « Montre-moi : Sac plastique »).
 *
 * Messages : window.postMessage, même origine uniquement, { canal: "bip-jeu", type, … }.
 * Réglages de la mascotte (défi 4) : { type: "mascotte", actif, intrusion, muet, reduit, clippy } ; Alt+M dans le jeu
 * renvoie « mascotte-basculer » (réduire / rappeler Bip, comme sur les pages).
 * Jeu ouvert seul (plein écran) ou copilote désactivé : `connecte` reste faux, Bip garde son comportement sans IA.
 */
const CANAL = "bip-jeu"

/** Les salles du jeu, telles que Bip peut y emmener le visiteur. */
export const SALLES_JEU = [
  { id: "musee", nom: "Musée des Étoiles" },
  { id: "casino", nom: "Casino Chronos" },
  { id: "surveillance", nom: "Salle de surveillance" },
  { id: "bonus", nom: "Galerie des remerciements" },
]

/** « Plan de ville papier » → « plan-de-ville-papier » (même règle que le catalogue du copilote). */
export function slug(titre) {
  return titre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

export class Pont {
  constructor() {
    this.dansSite = window.parent !== window
    /** Le copilote du site a répondu : la discussion IA est disponible. */
    this.connecte = false
    /** Une discussion est affichée (dans le jeu ou dans le panneau du site) : le jeu est en pause. */
    this.discussionOuverte = false
    this.ecouteurs = { connexion: new Set(), discussion: new Set(), fil: new Set(), humeur: new Set(), action: new Set(), mascotte: new Set() }
    if (!this.dansSite) return

    window.addEventListener("message", (e) => {
      if (e.source !== window.parent || e.origin !== window.location.origin) return
      const msg = e.data
      if (!msg || msg.canal !== CANAL) return
      // Réglages de la mascotte (défi 4) : indépendants du copilote, ils ne « connectent » pas la discussion IA
      if (msg.type === "mascotte") {
        const m = msg.actif
          ? { intrusion: Number(msg.intrusion) || 0, muet: Boolean(msg.muet), reduit: Boolean(msg.reduit), clippy: Boolean(msg.clippy) }
          : null
        return this.#emettre("mascotte", m)
      }
      if (msg.type === "deconnecte") return this.#changerConnexion(false)
      this.#changerConnexion(true)
      if (msg.type === "discussion") {
        this.#emettre("discussion", { ouverte: Boolean(msg.ouverte), vue: msg.vue === "jeu" ? "jeu" : "site" })
      } else if (msg.type === "fil") this.#emettre("fil", msg)
      else if (msg.type === "humeur" && typeof msg.pose === "string") this.#emettre("humeur", msg.pose)
      else if (msg.type === "action" && typeof msg.cible === "string") {
        this.#emettre("action", { cible: msg.cible, salle: typeof msg.salle === "string" ? msg.salle : undefined })
      }
    })

    // Le copilote peut être activé plus tard (panneau « Défis ») : on se signale tant qu'il n'a pas répondu
    this.envoyer("pret")
    this.minuteur = setInterval(() => !this.connecte && this.envoyer("pret"), 2000)
  }

  on(evenement, fn) {
    this.ecouteurs[evenement].add(fn)
    return () => this.ecouteurs[evenement].delete(fn)
  }

  envoyer(type, donnees = {}) {
    if (!this.dansSite) return
    window.parent.postMessage({ canal: CANAL, type, ...donnees }, window.location.origin)
  }

  #changerConnexion(connecte) {
    if (this.connecte === connecte) return
    this.connecte = connecte
    if (!connecte) this.discussionOuverte = false
    this.#emettre("connexion", connecte)
  }

  #emettre(evenement, valeur) {
    for (const fn of this.ecouteurs[evenement]) fn(valeur)
  }
}
