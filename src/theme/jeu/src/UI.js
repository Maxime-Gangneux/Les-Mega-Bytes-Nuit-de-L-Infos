/**
 * Interface HTML par-dessus le canvas : chargement, titre, HUD, bulles, dialogue de Bip, fondu.
 */
import { VisageMini } from "./robot/VisageMini.js"

const $ = (id) => document.getElementById(id)
const VITESSE_ECRITURE = 48 // caractères par seconde
const PAUSES = { ".": 280, "!": 280, "?": 280, "…": 360, ",": 110, ";": 140, ":": 140 }

const echapper = (c) => (c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c)

/** Espaces insécables de la typographie française : « titre », « ! », « ? »… ne se coupent pas. */
const typographier = (texte) => texte.replace(/« /g, "«\u00a0").replace(/ ([»!?:;])/g, "\u00a0$1")

/** Les `n` premiers caractères de `texte`, avec les « titres » mis en valeur. */
function rendreTexte(texte, n = texte.length) {
  let html = ""
  let dansTitre = false
  for (let i = 0; i < n; i++) {
    const c = texte[i]
    if (c === "«") {
      html += '<span class="mot-cle">«'
      dansTitre = true
    } else if (c === "»" && dansTitre) {
      html += "»</span>"
      dansTitre = false
    } else html += echapper(c)
  }
  return dansTitre ? `${html}</span>` : html
}

/** Délai avant le caractère suivant : pause naturelle après la ponctuation. */
function delaiApres(texte, i) {
  const c = texte[i]
  const suivant = texte[i + 1]
  if (PAUSES[c] && (suivant === " " || suivant === undefined || suivant === "»")) return PAUSES[c]
  return 1000 / VITESSE_ECRITURE
}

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
      bulleBipTexte: document.querySelector("#bulle-bip .bulle-bip-texte"),
      dialogueTag: document.querySelector(".dialogue-tag"),
      dialogueProgression: document.querySelector(".dialogue-progression"),
      dialogueSuite: document.querySelector(".dialogue-suite b"),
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
    /** Le visage de Bip dans ses dialogues : il parle pendant que le texte s'écrit. */
    this.visageDialogue = new VisageMini($("dialogue-visage"), 50)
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

  /** Allume le bouton E tactile quand une interaction est possible. */
  interactionDisponible(oui) {
    this.el.boutonInteragir.classList.toggle("actif", oui)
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
  /**
   * Remarque courte au-dessus de Bip, écrite comme une machine à écrire.
   * @param {string} texte
   * @param {number} duree temps d'affichage après la fin de l'écriture (ms)
   * @param {() => void} [surFin] appelée quand Bip a fini de « parler »
   * @param {(c: string, i: number) => void} [surCaractere]
   */
  bulleBip(texte, duree, surFin, surCaractere) {
    texte = typographier(texte)
    const el = this.el.bulleBip
    const zone = this.el.bulleBipTexte
    this.cacherBulleBip()
    zone.innerHTML = ""
    el.hidden = false
    // Relance l'animation d'apparition
    el.style.animation = "none"
    void el.offsetWidth
    el.style.animation = ""
    let n = 0
    const ecrire = () => {
      n += 1
      zone.innerHTML = rendreTexte(texte, n)
      surCaractere?.(texte[n - 1], n)
      if (n < texte.length) {
        this.minuteurBulleBip = setTimeout(ecrire, delaiApres(texte, n - 1))
      } else {
        surFin?.()
        const lecture = Math.max(1400, duree - texte.length * 20)
        this.minuteurBulleBip = setTimeout(() => {
          el.hidden = true
        }, lecture)
      }
    }
    ecrire()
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
      // La bulle reste entièrement dans l'écran, même si Bip est tout au bord
      const demi = el.offsetWidth / 2 + 10
      const x = Math.min(Math.max(position.x, demi), window.innerWidth - demi)
      const y = Math.max(position.y, el.offsetHeight + 24)
      el.style.left = `${x}px`
      el.style.top = `${y}px`
    }
  }

  // ---------- Dialogue avec Bip ----------
  get dialogueOuvert() {
    return !this.el.dialogue.hidden
  }

  /**
   * @param {string[]} lignes
   * @param {{ tag?: string, surEcriture?: (actif: boolean) => void, surCaractere?: (c: string, i: number) => void, surFin?: () => void }} options
   */
  ouvrirDialogue(lignes, { tag, surEcriture, surCaractere, surFin } = {}) {
    this.fermerDialogue(false)
    lignes = lignes.map(typographier)
    this.dialogueEtat = { lignes, index: 0, surEcriture, surCaractere, surFin, minuteur: 0, visible: 0 }
    this.el.dialogueTag.hidden = !tag
    this.el.dialogueTag.textContent = tag ?? ""
    this.el.dialogueProgression.innerHTML = lignes.length > 1 ? "<i></i>".repeat(lignes.length) : ""
    this.el.dialogue.hidden = false
    this.#ecrireLigne()
  }

  #ecrireLigne() {
    const etat = this.dialogueEtat
    const texte = etat.lignes[etat.index]
    etat.visible = 0
    this.el.dialogue.classList.remove("complet")
    this.el.dialogue.classList.add("parle")
    this.visageDialogue.pose = "talk"
    this.el.dialogueTexte.innerHTML = ""
    this.el.dialogueSuite.textContent = etat.index < etat.lignes.length - 1 ? "Suite" : "Fermer"
    this.el.dialogueProgression.querySelectorAll("i").forEach((point, i) => {
      point.className = i < etat.index ? "fait" : i === etat.index ? "actuel" : ""
    })
    etat.surEcriture?.(true)
    clearTimeout(etat.minuteur)
    const ecrire = () => {
      etat.visible += 1
      this.el.dialogueTexte.innerHTML = rendreTexte(texte, etat.visible)
      etat.surCaractere?.(texte[etat.visible - 1], etat.visible)
      if (etat.visible >= texte.length) this.#ligneComplete()
      else etat.minuteur = setTimeout(ecrire, delaiApres(texte, etat.visible - 1))
    }
    etat.minuteur = setTimeout(ecrire, 60)
  }

  #ligneComplete() {
    const etat = this.dialogueEtat
    clearTimeout(etat.minuteur)
    this.el.dialogueTexte.innerHTML = rendreTexte(etat.lignes[etat.index])
    etat.visible = etat.lignes[etat.index].length
    this.el.dialogue.classList.add("complet")
    this.el.dialogue.classList.remove("parle")
    this.visageDialogue.pose = etat.index === etat.lignes.length - 1 ? "celebrate" : "idle"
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
    this.el.dialogue.classList.remove("parle")
    if (!etat) return
    clearTimeout(etat.minuteur)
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
