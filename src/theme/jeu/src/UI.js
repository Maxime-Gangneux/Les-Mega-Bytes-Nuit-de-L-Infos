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
    this.#creerCartel()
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
      this.tailleBulleBip = null // le texte a changé : taille à remesurer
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
      // Taille mesurée seulement quand le texte change : lire offsetWidth à chaque image
      // forcerait le navigateur à recalculer la mise en page à chaque image
      this.tailleBulleBip ??= { l: el.offsetWidth, h: el.offsetHeight }
      // La bulle reste entièrement dans l'écran, même si Bip est tout au bord
      const demi = this.tailleBulleBip.l / 2 + 10
      const x = Math.round(Math.min(Math.max(position.x, demi), window.innerWidth - demi))
      const y = Math.round(Math.max(position.y, this.tailleBulleBip.h + 24))
      if (x !== this.xBulleBip || y !== this.yBulleBip) {
        this.xBulleBip = x
        this.yBulleBip = y
        el.style.left = `${x}px`
        el.style.top = `${y}px`
      }
    }
  }

  // ---------- Dialogue avec Bip ----------
  get dialogueOuvert() {
    return !this.el.dialogue.hidden
  }

  /**
   * @param {string[]} lignes
   * @param {{ tag?: string, cartel?: object, surLigne?: (index: number) => void, surEcriture?: (actif: boolean) => void, surCaractere?: (c: string, i: number) => void, surFin?: () => void }} options
   */
  ouvrirDialogue(lignes, { tag, cartel, surLigne, surEcriture, surCaractere, surFin } = {}) {
    this.fermerDialogue(false)
    lignes = lignes.map(typographier)
    this.dialogueEtat = { lignes, index: 0, surLigne, surEcriture, surCaractere, surFin, minuteur: 0, visible: 0 }
    if (cartel) this.afficherCartel(cartel)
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
    etat.surLigne?.(etat.index)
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
    this.cacherCartel()
    this.el.dialogue.classList.remove("parle")
    if (!etat) return
    clearTimeout(etat.minuteur)
    this.dialogueEtat = null
    etat.surEcriture?.(false)
    if (appelerFin) etat.surFin?.()
  }

  // ---------- Cartel (pièce du musée ou fiche d'une personne, affiché pendant que Bip présente) ----------

  #creerCartel() {
    const cartel = document.createElement("aside")
    cartel.id = "cartel"
    cartel.hidden = true
    cartel.setAttribute("aria-live", "polite")
    document.body.appendChild(cartel)
    this.el.cartel = cartel
  }

  /** Gabarit du cartel d'une pièce du musée. */
  static GABARIT_PIECE = `
      <p class="cartel-entete">Archives du musée · <span data-c="numero"></span></p>
      <h2 class="cartel-titre" data-c="titre"></h2>
      <p class="cartel-theme" data-c="theme"></p>
      <dl class="cartel-infos">
        <div><dt>Époque</dt><dd data-c="epoque"></dd></div>
        <div><dt>Collection</dt><dd data-c="collection"></dd></div>
      </dl>
      <h3>Description</h3>
      <p class="cartel-texte" data-c="description"></p>
      <h3>Son histoire</h3>
      <p class="cartel-texte" data-c="histoire"></p>
      <div class="cartel-archive">
        <h3><span class="cartel-onde" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Archive audio · témoignage reconstitué</h3>
        <blockquote data-c="temoignage"></blockquote>
        <p class="cartel-source" data-c="source"></p>
      </div>
      <p class="cartel-slogan">« Hier était notre quotidien. Demain sera votre héritage. »</p>`

  /** Gabarit de la fiche d'une personne (galerie des remerciements). */
  static GABARIT_PERSONNE = `
      <p class="cartel-entete" data-c="entete"></p>
      <div class="cartel-personne">
        <img class="cartel-photo" alt="" />
        <div>
          <h2 class="cartel-titre" data-c="titre"></h2>
          <p class="cartel-theme" data-c="sousTitre"></p>
        </div>
      </div>
      <div class="cartel-sections"></div>
      <blockquote class="cartel-message" hidden></blockquote>
      <p class="cartel-slogan">Merci pour votre travail et votre confiance.</p>`

  /**
   * Pièce du musée : { numero, titre, theme, epoque, collection, couleur, description, histoire, temoignage, source }.
   * Personne : { type: "personne", entete, titre, sousTitre, couleur, image, sections: [{ titre, texte }], message }.
   */
  afficherCartel(cartel) {
    const el = this.el.cartel
    const personne = cartel.type === "personne"
    el.innerHTML = personne ? UI.GABARIT_PERSONNE : UI.GABARIT_PIECE
    if (personne) {
      const photo = el.querySelector(".cartel-photo")
      photo.src = cartel.image ?? ""
      photo.alt = `Portrait : ${cartel.titre}`
      photo.onerror = () => (photo.hidden = true)
      const sections = el.querySelector(".cartel-sections")
      for (const { titre, texte } of cartel.sections ?? []) {
        const h3 = document.createElement("h3")
        h3.textContent = titre
        const p = document.createElement("p")
        p.className = "cartel-texte"
        p.textContent = typographier(texte)
        sections.append(h3, p)
      }
      if (cartel.message) {
        const message = el.querySelector(".cartel-message")
        message.textContent = `« ${cartel.message} »`
        message.hidden = false
      }
    }
    for (const champ of el.querySelectorAll("[data-c]")) {
      const valeur = cartel[champ.dataset.c] ?? ""
      champ.textContent = champ.dataset.c === "temoignage" ? `« ${valeur} »` : typographier(valeur)
    }
    el.style.setProperty("--cartel-accent", cartel.couleur ?? "#ffd36e")
    el.classList.remove("archive")
    el.scrollTop = 0
    el.hidden = false
  }

  cacherCartel() {
    if (this.el.cartel.hidden) return
    this.el.cartel.hidden = true
    window.speechSynthesis?.cancel() // l'archive audio s'arrête avec le cartel
  }

  /** Met en valeur l'archive audio du cartel pendant sa lecture. */
  marquerArchive(actif) {
    this.el.cartel.classList.toggle("archive", actif)
    if (actif) this.el.cartel.querySelector(".cartel-archive")?.scrollIntoView({ block: "nearest", behavior: "smooth" })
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
