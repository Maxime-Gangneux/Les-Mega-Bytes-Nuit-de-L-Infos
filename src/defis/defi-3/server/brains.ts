import type { BrainOutput, ChatRequest } from "./dto"
import { META_MARK, parseLegacyJson, parseMeta } from "./dto"
import { config } from "./guard"
import { buildSystemPrompt, type Mood } from "./persona"
import { searchExhibits, type Exhibit } from "./catalog"

export const ERASED = "Je n'ai rien sur ça dans les fiches du musée, et je préfère ne pas l'inventer."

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
  const text = (idx >= 0 ? full.slice(0, idx) : full).trim()
  if (!text) throw new Error("Ollama output empty")
  const meta = idx >= 0 ? parseMeta(full.slice(idx + META_MARK.length), req.scene) : null

  return {
    text,
    clarity: interrupted ? "blurry" : (meta?.clarity ?? "blurry"),
    sources: meta?.sources ?? [],
    limits: interrupted ? "Réponse interrompue avant la fin." : meta?.limits,
    actions: interrupted ? [] : (meta?.actions ?? []),
    suggestions: meta?.suggestions ?? [],
  }
}

/** Mode dégradé : recherche par mots-clés + visite pré-composée, sans IA. */
export const rulesBrain: Brain = async (req, _mood, ctx) => {
  const fromMessage = Number(/(\d{1,3})\s*(?:min|minutes)\b/i.exec(req.message)?.[1])
  const budget = req.profile.minutes ?? (fromMessage > 0 ? fromMessage : undefined)
  const hits = ctx.hits.length ? ctx.hits : searchExhibits(req.message)
  if (!hits.length) {
    return {
      text: `${ERASED} Essaie un thème : énergie, santé, océan ou mémoire.`,
      clarity: "erased",
      sources: [],
      limits: "Mode manuel : recherche par mots-clés uniquement.",
      actions: [],
      suggestions: ["Visite sur l'énergie", "Visite sur la santé"],
    }
  }
  let left = budget ?? Infinity
  const visit = hits.filter((e) => (left >= e.minutes ? ((left -= e.minutes), true) : false)).slice(0, 4)
  const picked = visit.length ? visit : hits.slice(0, 1)
  const ids = new Set(req.scene.elements.map((e) => e.id))
  const room = `room-${picked[0].room}`
  return {
    text:
      "Voici une visite possible : " +
      picked.map((e) => `**${e.title}** (salle ${e.room}, ${e.minutes} min)`).join(", puis ") +
      ". Rappel : ces inventions sont fictives.",
    clarity: "clear",
    sources: picked.map((e) => e.id),
    limits: "Mode manuel : sélection par mots-clés, sans IA.",
    actions: ids.has(room) ? [{ type: "point", target: room }] : [],
    suggestions: ["Une visite plus courte", "Un autre thème"],
  }
}
