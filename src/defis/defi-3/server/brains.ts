import type { BrainOutput, ChatRequest } from "./dto"
import { META_MARK, parseLegacyJson, parseMeta } from "./dto"
import { config } from "./guard"
import { buildSystemPrompt, type Mood } from "./persona"
import { EXHIBITS, SALLES, searchExhibits, type Exhibit, type SalleJeu } from "./catalog"

export const ERASED = "Je n'ai rien sur ça dans mes fiches, et je préfère ne pas l'inventer."

export type BrainContext = {
  /** Fiches trouvées par la recherche (mini-RAG). */
  hits: Exhibit[]
  /** Annule l'appel si le visiteur ferme ou arrête. */
  signal?: AbortSignal
  /** Reçoit le texte au fil de l'eau (streaming). */
  onText?: (chunk: string) => void
}

/** Interface unique : le LLM et les règles la respectent, le mode dégradé n'est qu'un autre cerveau. */
export type Brain = (req: ChatRequest, mood: Mood, ctx: BrainContext) => Promise<BrainOutput>

export const llmBrain: Brain = async (req, mood, ctx) => {
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (config.user) {
    // Accès protégé par identifiants (basic auth), lus côté serveur uniquement
    headers.Authorization = "Basic " + Buffer.from(`${config.user}:${config.password}`).toString("base64")
  }

  const controller = new AbortController()
  const onClientAbort = () => controller.abort(ctx.signal?.reason ?? new Error("client-abort"))
  ctx.signal?.addEventListener("abort", onClientAbort, { once: true })
  // Délai avant le premier mot, puis durée totale
  const firstWord = setTimeout(() => controller.abort(new Error("timeout-premier-mot")), config.timeoutMs)
  const total = setTimeout(() => controller.abort(new Error("timeout-total")), config.totalMs)

  let full = "" // tout ce que le modèle a écrit
  let started = false
  let jsonMode = false // le modèle a répondu en JSON pur malgré la consigne : on n'affiche rien avant la fin
  let emitted = 0
  let interrupted = false
  const HOLD = META_MARK.length - 1 // on retient quelques caractères : le séparateur peut arriver coupé en deux

  const flush = (final = false) => {
    if (jsonMode) return
    const idx = full.indexOf(META_MARK)
    const limit = idx >= 0 ? idx : final ? full.length : Math.max(0, full.length - HOLD)
    if (limit > emitted) {
      ctx.onText?.(full.slice(emitted, limit))
      emitted = limit
    }
  }

  try {
    const res = await fetch(`${config.host}/api/chat`, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        stream: true,
        think: false, // Qwen3 : pas de mode réflexion (latence)
        options: { temperature: 0.5, num_predict: config.maxTokens },
        messages: [
          { role: "system", content: buildSystemPrompt(req, mood, ctx.hits) },
          ...req.history.map((t) => ({ role: t.role, content: t.text })),
          { role: "user", content: req.message },
        ],
      }),
    })
    if (!res.ok || !res.body) throw new Error(`Ollama HTTP ${res.status}`)

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ""
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        let nl: number
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim()
          buf = buf.slice(nl + 1)
          if (!line) continue
          let piece = ""
          try {
            piece = (JSON.parse(line) as { message?: { content?: string } }).message?.content ?? ""
          } catch {
            continue
          }
          if (!piece) continue
          if (!started) {
            piece = piece.trimStart()
            if (!piece) continue
            started = true
            clearTimeout(firstWord)
            jsonMode = piece.startsWith("{")
          }
          full += piece
          flush()
        }
      }
    } catch (err) {
      // Coupure en cours de route : on garde ce qui a déjà été écrit, sauf si c'est le visiteur qui a annulé
      if (!started || ctx.signal?.aborted) throw err
      interrupted = true
    }
  } finally {
    clearTimeout(firstWord)
    clearTimeout(total)
    ctx.signal?.removeEventListener("abort", onClientAbort)
  }

  flush(true)

  if (jsonMode) {
    const legacy = parseLegacyJson(full, req.scene)
    if (!legacy) throw new Error("Ollama output invalid")
    ctx.onText?.(legacy.text)
    return {
      text: legacy.text,
      clarity: legacy.meta.clarity ?? "blurry",
      sources: legacy.meta.sources,
      limits: legacy.meta.limits,
      actions: legacy.meta.actions,
      suggestions: legacy.meta.suggestions,
    }
  }

  const idx = full.indexOf(META_MARK)
  const meta = idx >= 0 ? parseMeta(full.slice(idx + META_MARK.length), req.scene) : null
  let text = (idx >= 0 ? full.slice(0, idx) : full).trim()
  // Petit modèle pressé : parfois il n'écrit que l'action (« emmène-moi au casino ») sans phrase
  if (!text && meta?.actions.length) {
    text = "C'est parti, clique sur le bouton juste en dessous !"
    ctx.onText?.(text)
  }
  if (!text) throw new Error("Ollama output empty")

  return {
    text,
    clarity: interrupted ? "blurry" : (meta?.clarity ?? "blurry"),
    sources: meta?.sources ?? [],
    limits: interrupted ? "Réponse interrompue avant la fin." : meta?.limits,
    actions: interrupted ? [] : (meta?.actions ?? []),
    suggestions: meta?.suggestions ?? [],
  }
}

const SALLE_DEMANDEE: [SalleJeu, RegExp][] = [
  ["casino", /casino|chronos|jackpot/i],
  ["surveillance", /surveillance|cam[ée]ras?|[ée]crans?|laser/i],
  ["bonus", /bonus|myst[eè]re/i],
  ["musee", /mus[ée]e|hall|rotonde/i],
]

const sansAccents = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")

/**
 * « Emmène-moi au casino » → "casino" : une salle nommée avec un verbe de déplacement.
 * Pas quand une œuvre précise est nommée (« téléporte-moi devant la Carte météo vivante ») : là, c'est l'œuvre qui compte.
 */
export function salleDemandee(message: string): SalleJeu | undefined {
  if (!/emm[eè]ne|am[eè]ne|aller|allons|\bva\b|direction|conduis|guide-moi|o[uù] est|t[ée]l[ée]port/i.test(message)) return undefined
  const m = sansAccents(message)
  if (EXHIBITS.some((e) => m.includes(sansAccents(e.title)))) return undefined
  return SALLE_DEMANDEE.find(([, re]) => re.test(message))?.[0]
}

/** Mode dégradé : recherche par mots-clés + visite pré-composée, sans IA. */
export const rulesBrain: Brain = async (req, _mood, ctx) => {
  const ids = new Set(req.scene.elements.map((e) => e.id))

  // « Emmène-moi au casino » : réponse directe, avec le bouton pour y aller
  const salle = salleDemandee(req.message)
  if (salle) {
    const cible = `jeu-salle-${salle}`
    const ici = req.jeu?.salle === salle
    return {
      text: ici
        ? `On y est déjà : c'est ici, ${SALLES[salle].nom} ! ${SALLES[salle].description}`
        : `Direction ${SALLES[salle].nom} ! Clique sur « Téléporte-moi » et j'active le portail. ${SALLES[salle].description}`,
      clarity: "clear",
      sources: EXHIBITS.filter((e) => e.room === salle).slice(0, 2).map((e) => e.id),
      limits: "Mode manuel : réponse préparée à l'avance.",
      actions: !ici && ids.has(cible) ? [{ type: "point", target: cible }] : [],
      suggestions: ["Qu'y a-t-il à voir ici ?", "Retour au musée"],
    }
  }

  // Ce qu'il reste à voir dans la salle du jeu (calculé, sans IA)
  if (req.jeu && /reste [àa] voir|pas encore vu|quoi d'autre/i.test(req.message)) {
    const reste = EXHIBITS.filter((e) => e.room === req.jeu?.salle && e.cible !== false && !req.jeu.vus.includes(e.title))
    const premier = reste.find((e) => ids.has(`jeu-objet-${e.id}`))
    return {
      text: reste.length
        ? `Il te reste ${reste.length} chose${reste.length > 1 ? "s" : ""} à voir ici : ${reste.map((e) => `**${e.title}**`).join(", ")}.`
        : `Tu as tout vu dans cette salle, bravo ! On se téléporte ailleurs ?`,
      clarity: "clear",
      sources: reste.slice(0, 6).map((e) => e.id),
      limits: "Mode manuel : liste calculée à partir des fiches.",
      actions: premier ? [{ type: "point", target: `jeu-objet-${premier.id}` }] : [],
      suggestions: ["Emmène-moi au casino", "Fais-moi un quiz"],
    }
  }

  // Questions sur le jeu ou les défis : réponses écrites à l'avance
  if (/que (sais|peux)[- ]tu|[àa] quoi tu sers|tu peux m'aider|qui es[- ]tu|tu es qui/i.test(req.message)) {
    return {
      text:
        "Je suis Bip, le robot guide du Musée des Étoiles. Je sais :\n" +
        "- te **téléporter** dans une autre salle ;\n- te **guider** jusqu'à une œuvre ;\n" +
        "- **composer une visite** selon ton temps ;\n- te **raconter** une œuvre ;\n- t'expliquer les **défis** du site.",
      clarity: "clear",
      sources: [],
      limits: "Mode manuel : réponse préparée à l'avance.",
      actions: [],
      suggestions: ["Emmène-moi au casino", "Compose-moi une visite de 5 minutes"],
    }
  }
  if (/comment (on )?joue|touches?|commandes?|contr[ôo]les?/i.test(req.message)) {
    return {
      text: "Pour jouer : **ZQSD** ou les flèches pour marcher, la souris pour regarder, **E** devant une œuvre pour que je la raconte, **T** pour me parler, **Échap** pour les réglages. Sur mobile : joystick à gauche et bouton « Bip ».",
      clarity: "clear",
      sources: [],
      limits: "Mode manuel : réponse préparée à l'avance.",
      actions: [],
      suggestions: ["Les objets de 2026 en 5 minutes", "C'est quoi les défis ?"],
    }
  }
  if (/d[ée]fis?\b/i.test(req.message) && req.defis.length) {
    return {
      text:
        "Le site a des défis, activables dans le panneau « Défis » en bas à gauche :\n" +
        req.defis.map((d) => `- **${d.nom}**${d.actif ? "" : " (désactivé)"} : ${d.description}`).join("\n"),
      clarity: "clear",
      sources: [],
      limits: "Mode manuel : descriptions fournies par chaque défi.",
      actions: [],
      suggestions: ["Visite du musée", "Comment on joue ?"],
    }
  }

  const fromMessage = Number(/(\d{1,3})\s*(?:min|minutes)\b/i.exec(req.message)?.[1])
  const budget = req.profile.minutes ?? (fromMessage > 0 ? fromMessage : undefined)
  const hits = ctx.hits.length ? ctx.hits : searchExhibits(req.message)
  if (!hits.length) {
    return {
      text: `${ERASED} Essaie : les objets du quotidien, les tableaux, les bornes du casino ou la surveillance.`,
      clarity: "erased",
      sources: [],
      limits: "Mode manuel : recherche par mots-clés uniquement.",
      actions: [],
      suggestions: ["Les objets de la rotonde", "Les bornes du casino"],
    }
  }
  let left = budget ?? Infinity
  const visit = hits.filter((e) => (left >= e.minutes ? ((left -= e.minutes), true) : false)).slice(0, 5)
  const picked = visit.length ? visit : hits.slice(0, 1)
  // Dans le jeu : je t'emmène voir la première œuvre (si elle est dans la salle), sinon dans sa salle
  const cible = [`jeu-objet-${picked[0].id}`, `jeu-salle-${picked[0].room}`].find((id) => ids.has(id))
  const partielle = picked.some((e) => e.partial)
  return {
    text:
      (picked.length > 1 ? "Voici une visite possible : " : "Voici ce que j'ai : ") +
      picked.map((e) => `**${e.title}** (${SALLES[e.room].nom}, ${e.zone})`).join(", puis ") +
      (picked.length === 1 ? `. ${picked[0].summary}` : ".") +
      (partielle ? " Attention, une de ces fiches est incomplète." : ""),
    clarity: partielle ? "blurry" : "clear",
    sources: picked.map((e) => e.id),
    limits: "Mode manuel : sélection par mots-clés, sans IA.",
    actions: cible ? [{ type: "point", target: cible }] : [],
    suggestions: ["Une visite plus courte", "Une autre salle"],
  }
}
