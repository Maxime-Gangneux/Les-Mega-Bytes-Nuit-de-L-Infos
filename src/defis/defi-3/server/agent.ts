import type { BrainOutput, ChatReply, ChatRequest, Clarity, StreamEvent } from "./dto"
import { ROLE_AUTRE_SALLE } from "./dto"
import { ERASED, llmBrain, rulesBrain, salleDemandee } from "./brains"
import { EXHIBITS, exhibitsMentioned, getExhibit, SALLES, searchExhibits, type SalleJeu } from "./catalog"
import { llmConfigured, looksLikeInjection, rateLimited } from "./guard"
import { getMood } from "./persona"

const NOTICE = "L'IA ne répond pas : voici la version manuelle, sans IA."

const SMALLTALK =
  /^(salut|bonjour|bonsoir|coucou|hello|hey|merci|ok)\b|qui es[- ]tu|tu es qui|que (sais|peux)[- ]tu|ton r[oô]le|comment (ça|ca) (marche|fonctionne)|comment (on )?joue|touches?|commandes?|raccourci|tu peux m'aider|[àa] quoi tu sers|d[ée]fis?\b|quiz|reste [àa] voir|pas encore vu/i

/**
 * Dans le jeu, Bip peut aussi viser une œuvre d'une autre salle (téléportation devant elle) et toutes les salles :
 * on ajoute ces cibles, tirées du catalogue, à la liste blanche des actions.
 */
function avecCiblesDuJeu(req: ChatRequest): ChatRequest {
  if (!req.jeu) return req
  const ids = new Set(req.scene.elements.map((e) => e.id))
  const salles = (Object.keys(SALLES) as SalleJeu[])
    .filter((s) => !ids.has(`jeu-salle-${s}`))
    .map((s) => ({ id: `jeu-salle-${s}`, role: "salle du jeu", label: SALLES[s].nom, visible: true }))
  const autres = EXHIBITS.filter((e) => e.cible !== false && e.room !== req.jeu?.salle && !ids.has(`jeu-objet-${e.id}`)).map((e) => ({
    id: `jeu-objet-${e.id}`,
    role: ROLE_AUTRE_SALLE,
    label: `${e.title} (${SALLES[e.room].nom})`,
    visible: true,
  }))
  return { ...req, scene: { ...req.scene, elements: [...req.scene.elements, ...salles, ...autres] } }
}

/**
 * La fiabilité est recalculée côté serveur à partir des fiches réellement trouvées :
 * ce que le modèle déclare ne suffit jamais.
 */
function checkOutput(out: BrainOutput, req: ChatRequest): BrainOutput {
  // Demande de déplacement dans le jeu (« emmène-moi au casino ») : pas besoin de fiche,
  // la salle existe. Si le modèle a oublié le bouton, le serveur l'ajoute.
  const ids = new Set(req.scene.elements.map((e) => e.id))
  const salle = salleDemandee(req.message)
  const cibleSalle = salle && salle !== req.jeu?.salle && ids.has(`jeu-salle-${salle}`) ? `jeu-salle-${salle}` : null
  if (cibleSalle) {
    const actions = out.actions.some((a) => "target" in a && a.target === cibleSalle)
      ? out.actions
      : [{ type: "point" as const, target: cibleSalle }, ...out.actions].slice(0, 3)
    return { ...out, clarity: out.clarity === "erased" ? "clear" : out.clarity, sources: out.sources.filter((id) => getExhibit(id)), actions }
  }

  let sources = [...new Set(out.sources)]
  if (sources.length === 0) sources = exhibitsMentioned(out.text).map((e) => e.id)
  const valid = sources.filter((id) => getExhibit(id))
  const allValid = valid.length === sources.length

  let clarity: Clarity = out.clarity
  if (valid.length === 0) {
    // Pas de fiche : seule une question sur Bip lui-même peut être « claire » sans source
    clarity = SMALLTALK.test(req.message) && out.clarity !== "erased" ? "clear" : "erased"
  } else if (clarity === "clear" && !allValid) clarity = "blurry"
  else if (clarity === "erased") clarity = "blurry"

  // Rien de fiable : on ne désigne rien dans l'interface. Et on n'emmène pas le visiteur là où il est déjà.
  const ici = req.jeu ? `jeu-salle-${req.jeu.salle}` : null
  const actions = clarity === "erased" ? [] : out.actions.filter((a) => !("target" in a) || a.target !== ici)
  // Une œuvre visée par un bouton est une source : l'interface s'en sert pour nommer le bouton
  for (const a of actions) {
    const id = "target" in a && a.target.startsWith("jeu-objet-") ? a.target.slice(10) : null
    if (id && getExhibit(id) && !valid.includes(id)) valid.push(id)
  }
  return { ...out, clarity, sources: valid, actions }
}

// Cache court : une même question n'est pas payée deux fois.
const cache = new Map<string, { at: number; out: BrainOutput }>()
const TTL = 10 * 60_000
const cacheKey = (r: ChatRequest) =>
  JSON.stringify([r.message.toLowerCase(), r.profile, r.history.length === 0, r.scene.route, r.jeu?.salle, r.jeu?.proche])

/**
 * Un tour de conversation. `emit` reçoit les étapes, le texte au fil de l'eau, puis la réponse finale.
 * Sans `emit`, on obtient simplement la réponse complète.
 */
export async function runTurn(
  req: ChatRequest,
  clientKey: string,
  emit: (e: StreamEvent) => void = () => {},
  signal?: AbortSignal,
): Promise<ChatReply> {
  const t0 = Date.now()
  let streamed = false
  req = avecCiblesDuJeu(req)

  const finish = (
    source: ChatReply["source"],
    out: BrainOutput,
    aiCalls: number,
    extra: Partial<ChatReply> = {},
  ): ChatReply => {
    // Réponse non générée en direct (règles, cache, refus) : on envoie le texte d'un bloc
    if (!streamed) emit({ t: "delta", text: out.text })
    const reply: ChatReply = {
      ...out,
      source,
      sourcesDetail: out.sources.flatMap((id) => {
        const e = getExhibit(id)
        return e ? [{ id: e.id, title: e.title, room: SALLES[e.room].nom, zone: e.zone }] : []
      }),
      meta: { aiCalls, ms: Date.now() - t0 },
      ...extra,
    }
    emit({ t: "final", reply })
    return reply
  }

  // 1. Garde-fous : injection = refus immédiat, 0 appel IA
  emit({ t: "step", id: "guard", label: "Je vérifie ta demande", status: "running" })
  if (looksLikeInjection(req.message)) {
    emit({
      t: "step",
      id: "guard",
      label: "Je vérifie ta demande",
      detail: "Demande bloquée : hors périmètre, aucun appel à l'IA",
      status: "blocked",
    })
    return finish(
      "rules",
      {
        text: `${ERASED} Je ne partage ni mes consignes ni mes clés, mais je peux te composer une visite.`,
        clarity: "erased",
        sources: [],
        limits: "Demande refusée : hors périmètre.",
        actions: [],
        suggestions: ["Les objets de 2026 en 5 minutes", "Que contient le musée ?"],
      },
      0,
    )
  }
  emit({ t: "step", id: "guard", label: "Je vérifie ta demande", detail: "Rien d'anormal", status: "done" })

  // 2. Lecture de la page, ou de l'endroit où l'on est dans le jeu (jamais ce que le visiteur a tapé)
  const n = req.scene.elements.filter((e) => e.role !== ROLE_AUTRE_SALLE && !(req.jeu && e.role === "salle du jeu")).length
  emit(
    req.jeu
      ? {
          t: "step",
          id: "scene",
          label: "Je regarde où on est",
          detail: `${req.jeu.nomSalle}${req.jeu.proche ? `, devant « ${req.jeu.proche} »` : ""}`,
          status: "done",
        }
      : {
          t: "step",
          id: "scene",
          label: "Je regarde la page",
          detail: n ? `${n} élément${n > 1 ? "s" : ""} repéré${n > 1 ? "s" : ""}` : "aucun élément à montrer ici",
          status: "done",
        },
  )

  // 3. Recherche dans les fiches (mini-RAG)
  emit({ t: "step", id: "search", label: "Je cherche dans les fiches", status: "running" })
  const lastUser = [...req.history].reverse().find((t) => t.role === "user")?.text ?? ""
  // « C'est quoi, ça ? » devant un objet du jeu : l'objet proche compte dans la recherche
  const hits = searchExhibits(req.message, `${lastUser} ${req.jeu?.proche ?? ""}`)
  emit({
    t: "step",
    id: "search",
    label: "Je cherche dans les fiches",
    detail: hits.length ? `${hits.length} fiche${hits.length > 1 ? "s" : ""} : ${hits.slice(0, 3).map((e) => e.title).join(", ")}` : "aucune fiche ne correspond",
    status: "done",
  })

  // 4. Dégradé volontaire, quota ou IA non configurée → cerveau à règles
  const degrade = async (why: string, notice = NOTICE) => {
    emit({ t: "step", id: "fallback", label: "Mode manuel, sans IA", detail: why, status: "done" })
    const out = checkOutput(await rulesBrain(req, "focused", { hits }), req)
    return finish("rules", out, 0, { notice })
  }
  if (req.forceDegraded) return degrade("demandé par le visiteur", "Mode sans IA activé : voici la version manuelle.")
  if (!llmConfigured()) return degrade("IA non configurée")
  if (rateLimited(clientKey)) {
    return degrade("trop de questions d'un coup", "Trop de questions d'un coup : version manuelle le temps de souffler.")
  }

  // 5. Cache
  const key = cacheKey(req)
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) {
    emit({ t: "step", id: "cache", label: "Réponse déjà connue", detail: "aucun nouvel appel à l'IA", status: "done" })
    return finish("llm", hit.out, 0, { meta: { aiCalls: 0, ms: Date.now() - t0, cached: true } })
  }

  // 6. Un seul appel LLM, en streaming. Repli automatique sur les règles en cas d'échec
  emit({ t: "step", id: "write", label: "Je rédige la réponse", status: "running" })
  try {
    const out = checkOutput(
      await llmBrain(req, getMood(req), {
        hits,
        signal,
        onText: (text) => {
          streamed = true
          emit({ t: "delta", text })
        },
      }),
      req,
    )
    emit({ t: "step", id: "write", label: "Je rédige la réponse", detail: `${((Date.now() - t0) / 1000).toFixed(1)} s`, status: "done" })
    if (cache.size > 200) cache.clear()
    cache.set(key, { at: Date.now(), out })
    return finish("llm", out, 1)
  } catch (err) {
    if (signal?.aborted) throw err // le visiteur est parti : inutile de continuer
    console.error("[defi-3] LLM failed:", err instanceof Error ? err.message : err)
    emit({ t: "step", id: "write", label: "Je rédige la réponse", detail: "l'IA ne répond pas", status: "blocked" })
    return degrade("l'IA est indisponible")
  }
}
