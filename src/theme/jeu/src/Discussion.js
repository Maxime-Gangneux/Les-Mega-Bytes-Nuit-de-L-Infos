/**
 * La discussion avec Bip, DANS le jeu (même style que ses dialogues).
 *
 * C'est la même conversation que le panneau du site (défi 3) : le cerveau et l'historique restent côté site,
 * ce panneau n'est qu'une autre interface. Il reçoit le fil déjà mis en forme (message « fil » du pont)
 * et renvoie les questions, les clics sur les boutons et les demandes (nouvelle conversation, arrêt).
 */

import { VisageMini } from "./robot/VisageMini.js"

/** Ce que Bip sait faire : envoyé par le site avec des exemples adaptés à la salle (ceci n'est qu'un repli). */
const CAPACITES = [
  { id: "teleport", titre: "Je te téléporte", detail: "Dans une autre salle, en un clic.", exemple: "Emmène-moi au casino" },
  { id: "guide", titre: "Je te guide vers une œuvre", detail: "Je marche devant toi jusqu'à elle.", exemple: "Montre-moi le smartphone fissuré" },
  { id: "visite", titre: "Je compose ta visite", detail: "Selon le temps que tu as.", exemple: "Compose-moi une visite de 5 minutes" },
  { id: "quiz", titre: "Je te fais un quiz", detail: "Sur ce que tu as vu, ou ce qu'il te reste à voir.", exemple: "Qu'est-ce qu'il me reste à voir ici ?" },
  { id: "raconte", titre: "Je te raconte", detail: "Une œuvre, une salle, l'histoire du musée.", exemple: "Qu'y a-t-il à voir ici ?" },
  { id: "defis", titre: "Je t'explique les défis", detail: "Les modules du site, et j'ouvre leur page.", exemple: "C'est quoi les défis du site ?" },
]
const ICONES_CAPACITE = { teleport: "🌀", guide: "👣", visite: "⏱️", raconte: "📖", quiz: "🏆", defis: "🧩" }
/** Même code que les capacités : on sait ce que fait un bouton avant de cliquer. */
const ICONES_ACTION = { teleport: "🌀", guide: "👣", page: "↗", montrer: "➜" }

/** Les touches du jeu, affichées dans l'aide de la discussion. */
const RACCOURCIS = [
  [["Z", "Q", "S", "D"], "Marcher (ou les flèches)"],
  [["Souris"], "Regarder autour"],
  [["E"], "Écouter Bip devant une œuvre"],
  [["T"], "Me parler (cette discussion)"],
  [["Entrée"], "Envoyer ta question"],
  [["Échap"], "Revenir au jeu, puis pause"],
  [["Alt", "A"], "Ouvrir ou fermer la discussion"],
]

const echapper = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

/** Mini Markdown sûr : **gras**, listes « - », retours à la ligne. Tout est échappé avant. */
function markdown(texte) {
  const lignes = echapper(texte).split("\n")
  let html = ""
  let liste = false
  for (const brute of lignes) {
    const ligne = brute.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    const item = /^\s*(?:[-•]|\d+\.)\s+(.*)$/.exec(ligne)
    if (item) {
      if (!liste) html += "<ul>"
      liste = true
      html += `<li>${item[1]}</li>`
      continue
    }
    if (liste) html += "</ul>"
    liste = false
    if (ligne.trim()) html += `<p>${ligne}</p>`
  }
  if (liste) html += "</ul>"
  return html
}

const ICONES_FIABILITE = { clear: "✓", blurry: "≈", erased: "∅" }

export class Discussion {
  /**
   * @param {{ pont: import("./Pont.js").Pont, surOuverture: () => void, surFermeture: () => void }} options
   */
  constructor({ pont, surOuverture, surFermeture, surSaisie }) {
    this.pont = pont
    this.surOuverture = surOuverture
    this.surFermeture = surFermeture
    /** Le visiteur écrit (ou n'écrit plus) : le robot 3D le regarde, attentif. */
    this.surSaisie = surSaisie
    this.ouverte = false
    this.aide = false
    this.ecrit = false
    this.humeurSite = "idle"
    this.fil = { enCours: false, sansIA: false, capacites: CAPACITES, messages: [] }

    const $ = (id) => document.getElementById(id)
    this.el = $("discussion-bip")
    this.zone = $("db-zone")
    this.liste = $("db-fil")
    this.formulaire = $("db-formulaire")
    this.champ = $("db-champ")
    this.boutonEnvoyer = $("db-envoyer")
    this.etat = $("db-etat")
    this.annonce = $("db-annonce")
    this.boutonAide = $("db-aide")
    this.visage = new VisageMini($("db-visage"), 42)
    this.collee = true

    this.champ.addEventListener("input", () => this.#majSaisie())
    this.boutonAide.addEventListener("click", () => {
      this.aide = !this.aide
      this.boutonAide.setAttribute("aria-pressed", String(this.aide))
      this.rendre()
      this.zone.scrollTop = 0
    })

    this.formulaire.addEventListener("submit", (e) => {
      e.preventDefault()
      if (this.fil.enCours) return this.pont.envoyer("stop")
      this.poser(this.champ.value)
    })
    $("db-fermer").addEventListener("click", () => this.fermer())
    $("db-nouvelle").addEventListener("click", () => {
      this.pont.envoyer("nouvelle")
      this.champ.focus()
    })
    this.zone.addEventListener("scroll", () => {
      const z = this.zone
      this.collee = z.scrollHeight - z.scrollTop - z.clientHeight < 50
    })
    // Boutons générés dans le fil : relances, actions
    this.liste.addEventListener("click", (e) => {
      const bouton = e.target.closest("button")
      if (!bouton) return
      if (bouton.dataset.question) {
        this.aide = false
        this.boutonAide.setAttribute("aria-pressed", "false")
        this.poser(bouton.dataset.question)
      }
      else if (bouton.dataset.action) {
        const [id, index] = bouton.dataset.action.split(":").map(Number)
        // On referme pour laisser voir Bip agir dans la scène
        this.fermer()
        this.pont.envoyer("executer", { id, index })
      }
    })
    // Les touches tapées ici ne doivent pas faire bouger le visiteur
    this.el.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" && !(e.altKey && e.code === "KeyA")) e.stopPropagation()
    })
  }

  /** @param {{ notifier?: boolean }} [options] notifier = prévenir le site (faux quand c'est lui qui demande) */
  ouvrir({ notifier = true } = {}) {
    if (this.ouverte) return
    this.ouverte = true
    this.pont.discussionOuverte = true
    this.el.hidden = false
    this.surOuverture()
    if (notifier) this.pont.envoyer("ouvrir")
    this.collee = true
    this.rendre()
    setTimeout(() => this.champ.focus(), 60)
  }

  fermer({ notifier = true } = {}) {
    if (!this.ouverte) return
    this.ouverte = false
    this.pont.discussionOuverte = false
    this.el.hidden = true
    this.champ.blur()
    this.#majSaisie()
    if (notifier) this.pont.envoyer("fermer")
    this.surFermeture()
  }

  basculer() {
    if (this.ouverte) this.fermer()
    else this.ouvrir()
  }

  /** Humeur de Bip envoyée par le site (la même que celle du robot 3D et du panneau). */
  humeur(pose) {
    this.humeurSite = pose
    this.#majVisage()
  }

  #majSaisie() {
    const ecrit = this.ouverte && this.champ.value.trim().length > 0 && !this.fil.enCours
    if (ecrit !== this.ecrit) {
      this.ecrit = ecrit
      this.surSaisie?.(ecrit)
    }
    this.#majVisage()
  }

  /** Il t'écoute quand tu écris, sinon il suit l'humeur de la discussion. */
  #majVisage() {
    this.visage.pose = this.ecrit ? "listen" : this.humeurSite
  }

  /** Nouveau fil reçu du site (à chaque mot pendant une réponse). */
  majFil(fil) {
    const precedent = this.fil
    this.fil = { ...fil, capacites: fil.capacites?.length ? fil.capacites : CAPACITES }
    // Annonce pour lecteurs d'écran : « réfléchit » au début, puis la réponse complète (jamais mot à mot)
    const der = fil.messages.at(-1)
    const avant = precedent.messages.at(-1)
    if (der?.role === "assistant") {
      if (der.statut === "streaming" && !(avant?.id === der.id && avant.statut === "streaming")) this.annonce.textContent = "Bip réfléchit…"
      else if (der.statut !== "streaming" && avant?.statut === "streaming") this.annonce.textContent = `Bip : ${der.texte}`
    }
    if (this.ouverte) this.rendre()
  }

  poser(texte) {
    const t = String(texte).trim().slice(0, 600)
    if (!t || this.fil.enCours) return
    this.collee = true
    this.pont.envoyer("question", { texte: t })
    this.champ.value = ""
    this.#majSaisie()
  }

  rendre() {
    const { messages, enCours, sansIA } = this.fil
    this.etat.textContent = sansIA ? "Mode sans IA" : "Copilote IA"
    this.etat.classList.toggle("sans-ia", sansIA)
    const der = messages.at(-1)
    this.el.classList.toggle("parle", Boolean(der?.role === "assistant" && der.statut === "streaming" && der.texte))
    this.boutonEnvoyer.textContent = enCours ? "■" : "➤"
    this.boutonEnvoyer.setAttribute("aria-label", enCours ? "Arrêter la réponse" : "Envoyer")

    if (this.aide || !messages.length) {
      this.liste.innerHTML = `
        <li class="db-accueil">
          ${
            this.aide
              ? `<p class="db-section-titre">Ce que je sais faire</p>`
              : `<p><strong>Salut, c'est Bip !</strong> Je suis ton guide, et je peux agir dans le musée. Clique pour essayer :</p>`
          }
          ${this.#capacites()}
          ${this.aide ? `<p class="db-section-titre">Raccourcis</p>${this.#raccourcis()}` : ""}
        </li>`
      return
    }

    this.liste.innerHTML = messages
      .map((m, i) => (m.role === "user" ? this.#visiteur(m) : this.#bip(m, i === messages.length - 1)))
      .join("")
    if (this.collee) this.zone.scrollTop = this.zone.scrollHeight
  }

  #capacites() {
    return `<ul class="db-capacites">${this.fil.capacites
      .map(
        (c) => `<li><button type="button" class="db-capacite" data-question="${echapper(c.exemple)}">
          <span class="db-capacite-icone" aria-hidden="true">${ICONES_CAPACITE[c.id] ?? "✨"}</span>
          <span><b>${echapper(c.titre)}</b><small>${echapper(c.detail)} <q>${echapper(c.exemple.replace(/[«»]\s?|\s?[«»]/g, ""))}</q></small></span>
        </button></li>`,
      )
      .join("")}</ul>`
  }

  #raccourcis() {
    const kbd = (t) => t.map((k) => `<kbd>${echapper(k)}</kbd>`).join("")
    return `<dl class="db-raccourcis">${RACCOURCIS.map(([t, quoi]) => `<dt>${kbd(t)}</dt><dd>${echapper(quoi)}</dd>`).join("")}</dl>`
  }

  #visiteur(m) {
    return `<li class="db-visiteur"><span class="sr-only">Toi : </span>${echapper(m.texte)}</li>`
  }

  #bip(m, dernier) {
    const enCours = m.statut === "streaming"
    const etapeActive = m.etapes.findLast((e) => e.status === "running") ?? m.etapes.at(-1)
    const etapes = m.etapes.length
      ? `<details class="db-etapes"${enCours ? " open" : ""}>
           <summary>${enCours && etapeActive ? `<span class="db-pulse"></span>${echapper(etapeActive.label)}…` : `Ce que j'ai fait · ${m.etapes.length} étapes`}</summary>
           <ol>${m.etapes.map((e) => `<li class="${e.status}">${echapper(e.label)}${e.detail ? ` <span>· ${echapper(e.detail)}</span>` : ""}</li>`).join("")}</ol>
         </details>`
      : ""
    const notice = m.notice ? `<p class="db-notice">${echapper(m.notice)}</p>` : ""
    const texte = m.texte ? markdown(m.texte) : enCours ? `<p class="db-attente">Je réfléchis<span>.</span><span>.</span><span>.</span></p>` : ""
    const arret = m.statut === "stopped" ? `<p class="db-meta">Réponse arrêtée.</p>` : ""
    const fiabilite = m.fiabilite
      ? `<p class="db-fiabilite ${m.fiabilite.clarity}"><b>${ICONES_FIABILITE[m.fiabilite.clarity]} ${echapper(m.fiabilite.libelle)}</b>${
          m.sources.length ? ` · ${m.sources.map(echapper).join(", ")}` : ""
        }${m.limites ? `<br><span>${echapper(m.limites)}</span>` : ""}</p>`
      : ""
    const actions = m.actions
      .map((a, i) =>
        a
          ? `<button type="button" class="db-action ${a.genre}" data-action="${m.id}:${i}"><span class="db-genre" aria-hidden="true">${ICONES_ACTION[a.genre] ?? "➜"}</span>${echapper(a.libelle)}</button>`
          : "",
      )
      .join("")
    const relances =
      dernier && !enCours && m.suggestions.length
        ? `<div class="db-relances">${m.suggestions.map((s) => `<button type="button" data-question="${echapper(s)}">${echapper(s)}</button>`).join("")}</div>`
        : ""
    const meta = m.meta && !enCours ? `<p class="db-meta">${echapper(m.meta)}</p>` : ""
    return `<li class="db-bip${m.fiabilite?.clarity === "erased" ? " efface" : ""}"><span class="sr-only">Bip : </span>${etapes}${notice}<div class="db-texte">${texte}</div>${arret}${fiabilite}${
      actions ? `<div class="db-actions">${actions}</div>` : ""
    }${relances}${meta}</li>`
  }
}
