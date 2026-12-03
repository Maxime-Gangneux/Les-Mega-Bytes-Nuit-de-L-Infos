/**
 * Interface HTML par-dessus le canvas : chargement, titre, HUD, bulles, panneaux, fondu.
 */
const $ = (id) => document.getElementById(id)

export class UI {
  constructor({ mobile }) {
    this.mobile = mobile
    document.body.classList.toggle("mobile", mobile)
    this.el = {
      chargement: $("ecran-chargement"),
      barre: document.querySelector(".barre"),
      remplissage: document.querySelector(".barre-remplissage"),
      detail: document.querySelector(".chargement-detail"),
      titre: $("ecran-titre"),
      jouer: $("bouton-jouer"),
      hud: $("hud"),
      salle: $("hud-salle"),
      jetons: $("hud-jetons"),
      score: $("hud-score"),
      bulle: $("bulle-interaction"),
      bulleTexte: document.querySelector("#bulle-interaction span"),
      info: $("panneau-info"),
      infoCategorie: $("info-categorie"),
      infoTitre: $("info-titre"),
      infoTexte: $("info-texte"),
      infoFermer: $("info-fermer"),
      toast: $("toast"),
      tactile: $("tactile"),
      boutonInteragir: $("bouton-interagir"),
      boutonTirer: $("bouton-tirer"),
      fondu: $("fondu"),
    }
    this.el.infoFermer.addEventListener("click", () => this.fermerInfo())
    this.minuteurToast = 0
  }

  // ---------- Chargement ----------
  progression(ratio, detail) {
    const pourcent = Math.round(Math.min(1, Math.max(0, ratio)) * 100)
    this.el.remplissage.style.width = `${pourcent}%`
    this.el.barre.setAttribute("aria-valuenow", String(pourcent))
    if (detail) this.el.detail.textContent = detail
  }

  cacherChargement() {
    this.el.chargement.classList.remove("visible")
  }

  // ---------- Titre ----------
  afficherTitre(surJouer) {
    this.el.titre.classList.add("visible")
    this.el.jouer.addEventListener("click", surJouer, { once: true })
  }

  cacherTitre() {
    this.el.titre.classList.remove("visible")
  }

  // ---------- HUD ----------
  afficherHud() {
    this.el.hud.hidden = false
    if (this.mobile) this.el.tactile.hidden = false
  }

  majHud({ salle, jetons, score }) {
    if (salle !== undefined) this.el.salle.textContent = salle
    if (jetons !== undefined) this.el.jetons.textContent = String(jetons)
    if (score !== undefined) this.el.score.textContent = String(score)
  }

  afficherBoutonTirer(visible) {
    this.el.boutonTirer.hidden = !visible
  }

  // ---------- Bulle « Appuyer sur E » ----------
  /** @param {{x:number,y:number}|null} position position écran en pixels, ou null pour cacher */
  bulle(position, texte = "Interagir") {
    const { bulle, bulleTexte, boutonInteragir } = this.el
    boutonInteragir.classList.toggle("actif", Boolean(position))
    if (!position) {
      bulle.hidden = true
      return
    }
    if (bulleTexte.textContent !== texte) bulleTexte.textContent = texte
    bulle.style.left = `${position.x}px`
    bulle.style.top = `${position.y}px`
    bulle.hidden = false
  }

  // ---------- Panneau d'information ----------
  get infoOuverte() {
    return !this.el.info.hidden
  }

  ouvrirInfo({ categorie = "Pièce de collection", titre, texte }) {
    this.el.infoCategorie.textContent = categorie
    this.el.infoTitre.textContent = titre
    this.el.infoTexte.textContent = texte
    this.el.info.hidden = false
  }

  fermerInfo() {
    this.el.info.hidden = true
  }

  // ---------- Toast ----------
  toast(message, duree = 2200) {
    this.el.toast.textContent = message
    this.el.toast.hidden = false
    clearTimeout(this.minuteurToast)
    this.minuteurToast = setTimeout(() => {
      this.el.toast.hidden = true
    }, duree)
  }

  // ---------- Fondu ----------
  fondu(noir) {
    this.el.fondu.classList.toggle("noir", noir)
    return new Promise((resolve) => setTimeout(resolve, 380))
  }
}
