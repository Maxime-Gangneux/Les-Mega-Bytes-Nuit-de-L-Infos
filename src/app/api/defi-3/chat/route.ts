import { NextResponse } from "next/server"
import { runTurn } from "@/defis/defi-3/server/agent"
import { MAX_HISTORY, MAX_MESSAGE, parseChatRequest, type StreamEvent } from "@/defis/defi-3/server/dto"
import { config, llmConfigured } from "@/defis/defi-3/server/guard"

export const runtime = "nodejs"
export const maxDuration = 60

/** État public du copilote (pour la page de documentation). Aucun secret : ni clé, ni adresse du modèle. */
export async function GET() {
  return NextResponse.json({
    configured: llmConfigured(),
    model: config.model,
    rateLimitPerMin: config.rateLimitPerMin,
    maxTokens: config.maxTokens,
    timeoutSec: Math.round(config.timeoutMs / 1000),
    maxHistory: MAX_HISTORY,
    maxMessage: MAX_MESSAGE,
  }, { headers: { "Cache-Control": "no-store" } })
}

/**
 * POST /api/defi-3/chat
 *  - par défaut : une réponse JSON complète ;
 *  - avec `?stream=1` : un flux NDJSON (une ligne JSON par événement : step, delta, final).
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const req = parseChatRequest(body)
  if (!req) return NextResponse.json({ error: "invalid_request" }, { status: 400 })
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local"

  if (new URL(request.url).searchParams.get("stream") !== "1") {
    return NextResponse.json(await runTurn(req, ip, undefined, request.signal))
  }

  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: StreamEvent) => {
        try {
          controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"))
        } catch {
          /* le visiteur a fermé la connexion */
        }
      }
      try {
        await runTurn(req, ip, send, request.signal)
      } catch {
        /* annulé par le visiteur, ou déjà journalisé dans l'agent */
      }
      try {
        controller.close()
      } catch {}
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no", // pas de mise en tampon derrière un proxy
    },
  })
}
