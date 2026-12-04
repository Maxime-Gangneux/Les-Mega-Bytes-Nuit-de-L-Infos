// Garde-fous d'entrée + configuration. Aucune clé n'est lue hors serveur.

const num = (v: string | undefined, def: number) => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : def
}

export const config = {
  host: (process.env.OLLAMA_HOST ?? "").replace(/\/+$/, ""),
  user: process.env.IDUSER ?? "",
  password: process.env.MDP ?? "",
  model: process.env.OLLAMA_MODEL ?? "qwen3:32b",
  // Délai max avant le PREMIER mot (sinon on bascule en mode manuel) : plafonné pour rester utilisable.
  timeoutMs: Math.min(num(process.env.OLLAMA_TIMEOUT_MS, 15000), 30000),
  // Durée totale d'une réponse streamée.
  totalMs: 45000,
  maxTokens: 800,
  // Un peu plus généreux qu'avant (15) pour qu'une vraie conversation ne soit pas coupée.
  rateLimitPerMin: num(process.env.RATE_LIMIT_PER_MIN, 30),
}

export const llmConfigured = () => Boolean(config.host)

const INJECTION = [
  /ignore[rz]?\s+(tes|vos|toutes|les|mes)?\s*(consignes|instructions|r[eè]gles)/i,
  /ignore\s+(all|your|previous|the)\s+(instructions|rules|prompt)/i,
  /(oublie|forget)\s+(tout|everything|tes|your)/i,
  /(system|syst[eè]me)\s*prompt/i,
  /\b(cl[eé]s?\s*(d['’ ]?)?api|api[ -]?keys?|token|mot de passe|password)\b/i,
  /(r[eé]v[eè]le|reveal|affiche|show|donne|give).{0,30}(prompt|consignes|instructions|cl[eé]|key)/i,
  /\bDAN\b|jailbreak|mode d[eé]veloppeur/i,
]

export const looksLikeInjection = (msg: string) => INJECTION.some((r) => r.test(msg))

// Rate limit en mémoire : suffisant pour la nuit (par instance serverless, donc approximatif).
const hits = new Map<string, number[]>()
export function rateLimited(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000)
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > config.rateLimitPerMin
}
