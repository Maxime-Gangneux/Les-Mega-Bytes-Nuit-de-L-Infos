/**
 * La discussion avec Bip, DANS le jeu (même style que ses dialogues).
 *
 * C'est la même conversation que le panneau du site (défi 3) : le cerveau et l'historique restent côté site,
 * ce panneau n'est qu'une autre interface. Il reçoit le fil déjà mis en forme (message « fil » du pont)
 * et renvoie les questions, les clics sur les boutons et les demandes (nouvelle conversation, arrêt).
 */

/** Relances proposées tant que la conversation est vide. */
const DEPARTS = [
  { libelle: "Les trésors en 5 minutes", question: "Compose-moi une visite de 5 minutes des trésors du musée" },
  { libelle: "Emmène-moi au casino", question: "Emmène-moi au casino" },
  { libelle: "Qu'y a-t-il à voir ici ?", question: "Qu'est-ce qu'il y a à voir dans cette salle ?" },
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
  constructor({ pont, surOuverture, surFermeture }) {
    this.pont = pont
    this.surOuverture = surOuverture
    this.surFermeture = surFermeture
    this.ouverte = false
    this.fil = { enCours: false, sansIA: false, messages: [] }

    const $ = (id) => document.getElementById(id)
    this.el = $("discussion-bip")
    this.zone = $("db-zone")
    this.liste = $("db-fil")
    this.formulaire = $("db-formulaire")
    this.champ = $("db-champ")
    this.boutonEnvoyer = $("db-envoyer")
    this.etat = $("db-etat")
    this.annonce = $("db-annonce")
    this.collee = true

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
      if (bouton.dataset.question) this.poser(bouton.dataset.question)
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
    if (notifier) this.pont.envoyer("fermer")
    this.surFermeture()
  }

  basculer() {
    if (this.ouverte) this.fermer()
    else this.ouvrir()
  }

  /** Nouveau fil reçu du site (à chaque mot pendant une réponse). */
  majFil(fil) {
    const precedent = this.fil
    this.fil = fil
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
  }

  rendre() {
    const { messages, enCours, sansIA } = this.fil
    this.etat.textContent = sansIA ? "Mode sans IA" : "Copilote IA"
    this.etat.classList.toggle("sans-ia", sansIA)
    const der = messages.at(-1)
    this.el.classList.toggle("parle", Boolean(der?.role === "assistant" && der.statut === "streaming" && der.texte))
    this.boutonEnvoyer.textContent = enCours ? "■" : "➤"
    this.boutonEnvoyer.setAttribute("aria-label", enCours ? "Arrêter la réponse" : "Envoyer")

    if (!messages.length) {
      this.liste.innerHTML = `
        <li class="db-accueil">
          <p><strong>Pose-moi une question !</strong> Une œuvre, une visite selon ton temps, ou un endroit où aller : je t'y emmène.</p>
          <div class="db-relances">${DEPARTS.map((d) => `<button type="button" data-question="${echapper(d.question)}">${echapper(d.libelle)}</button>`).join("")}</div>
        </li>`
      return
    }

    this.liste.innerHTML = messages
      .map((m, i) => (m.role === "user" ? this.#visiteur(m) : this.#bip(m, i === messages.length - 1)))
      .join("")
    if (this.collee) this.zone.scrollTop = this.zone.scrollHeight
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
      .map((libelle, i) => (libelle ? `<button type="button" class="db-action" data-action="${m.id}:${i}">➜ ${echapper(libelle)}</button>` : ""))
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
