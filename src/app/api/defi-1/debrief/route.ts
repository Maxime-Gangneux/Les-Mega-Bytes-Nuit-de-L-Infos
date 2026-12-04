import { NextResponse } from "next/server"

import { debriefer, lireDemande } from "@/defis/defi-1/ia/serveur"

export const runtime = "nodejs"
export const maxDuration = 40

/**
 * POST /api/defi-1/debrief : débrief IA d'une session de casino (défi 1).
 * Corps : { jeu, chiffres: { clé: nombre }, signaux: [identifiant] }, validé par liste blanche.
 * Répond toujours 200 avec un texte : celui de l'IA, ou le repli calculé sans IA.
 */
export async function POST(request: Request) {
  const demande = lireDemande(await request.json().catch(() => null))
  if (!demande) return NextResponse.json({ error: "requete_invalide" }, { status: 400 })
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local"
  const reponse = await debriefer(demande, ip, request.signal)
  return NextResponse.json(reponse, { headers: { "Cache-Control": "no-store" } })
}
