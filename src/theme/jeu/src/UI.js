/**
 * Interface HTML par-dessus le canvas : chargement, titre, HUD, bulles, dialogue de Bip, fondu.
 */
const $ = (id) => document.getElementById(id)
const VITESSE_ECRITURE = 45 // caractères par seconde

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
      fps: $("hud-fps"),
      pause: $("bouton-pause"),
      bulle: $("bulle-interaction"),
      bulleTexte: document.querySelector("#bulle-interaction span"),
      bulleBip: $("bulle-bip"),
      dialogue: $("dialogue"),
      dialogueTexte: $("dialogue-texte"),
      toast: $("toast"),
      tactile: $("tactile"),
      boutonInteragir: $("bouton-interagir"),
      boutonTirer: $("bouton-tirer"),
      fondu: $("fondu"),
    }
    this.minuteurToast = 0
    this.minuteurBulleBip = 0
    /** Fonction appelée par ouvrirInfo (branchée sur Bip dans main.js). */
    this.presentateur = null
    this.dialogueEtat = null
    this.el.dialogue.addEventListener("click", () => this.avancerDialogue())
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

  afficherFps(visible) {
    this.el.fps.hidden = !visible
  }

  majFps(valeur) {
    this.el.fps.textContent = `${valeur} ips`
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

  // ---------- Bulle de remarque de Bip ----------
  bulleBip(texte, duree, surFin) {
    const el = this.el.bulleBip
    el.textContent = texte
    el.hidden = false
    clearTimeout(this.minuteurBulleBip)
    this.minuteurBulleBip = setTimeout(() => {
      el.hidden = true
      surFin?.()
    }, duree)
    // La bouche s'arrête un peu avant la fin
    setTimeout(() => surFin?.(), Math.min(duree, 400 + texte.length * 35))
  }

  cacherBulleBip() {
    clearTimeout(this.minuteurBulleBip)
    this.el.bulleBip.hidden = true
  }

  /** Position écran de Bip (null s'il est hors champ : la bulle passe en haut de l'écran). */
  placerBulleBip(position) {
    const el = this.el.bulleBip
    if (el.hidden) return
    el.classList.toggle("hors-ecran", !position)
    if (position) {
      el.style.left = `${position.x}px`
      el.style.top = `${position.y}px`
    }
  }

  // ---------- Dialogue avec Bip ----------
  get dialogueOuvert() {
    return !this.el.dialogue.hidden
  }

  /**
   * @param {string[]} lignes
   * @param {{ surEcriture?: (actif: boolean) => void, surCaractere?: (c: string, i: number) => void, surFin?: () => void }} options
   */
  ouvrirDialogue(lignes, { surEcriture, surCaractere, surFin } = {}) {
    this.fermerDialogue(false)
    this.dialogueEtat = { lignes, index: 0, surEcriture, surCaractere, surFin, minuteur: 0, visible: 0 }
    this.el.dialogue.hidden = false
    this.#ecrireLigne()
  }

  #ecrireLigne() {
    const etat = this.dialogueEtat
    const texte = etat.lignes[etat.index]
    etat.visible = 0
    this.el.dialogue.classList.remove("complet")
    this.el.dialogueTexte.textContent = ""
    etat.surEcriture?.(true)
    clearInterval(etat.minuteur)
    etat.minuteur = setInterval(() => {
      etat.visible += 1
      this.el.dialogueTexte.textContent = texte.slice(0, etat.visible)
      etat.surCaractere?.(texte[etat.visible - 1], etat.visible)
      if (etat.visible >= texte.length) this.#ligneComplete()
    }, 1000 / VITESSE_ECRITURE)
  }

  #ligneComplete() {
    const etat = this.dialogueEtat
    clearInterval(etat.minuteur)
    this.el.dialogueTexte.textContent = etat.lignes[etat.index]
    etat.visible = etat.lignes[etat.index].length
    this.el.dialogue.classList.add("complet")
    etat.surEcriture?.(false)
  }

  /** E / toucher : termine la ligne en cours, puis passe à la suivante, puis ferme. */
  avancerDialogue() {
    const etat = this.dialogueEtat
    if (!etat) return
    if (etat.visible < etat.lignes[etat.index].length) return this.#ligneComplete()
    etat.index += 1
    if (etat.index < etat.lignes.length) this.#ecrireLigne()
    else this.fermerDialogue()
  }

  fermerDialogue(appelerFin = true) {
    const etat = this.dialogueEtat
    this.el.dialogue.hidden = true
    if (!etat) return
    clearInterval(etat.minuteur)
    this.dialogueEtat = null
    etat.surEcriture?.(false)
    if (appelerFin) etat.surFin?.()
  }

  // ---------- Fiches d'objets (racontées par Bip) ----------
  get infoOuverte() {
    return this.dialogueOuvert
  }

  ouvrirInfo(fiche) {
    if (this.presentateur) this.presentateur(fiche)
    else this.ouvrirDialogue([fiche.titre, fiche.texte])
  }

  fermerInfo() {
    this.fermerDialogue()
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
