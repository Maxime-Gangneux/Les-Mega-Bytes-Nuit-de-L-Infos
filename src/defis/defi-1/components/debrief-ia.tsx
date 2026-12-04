"use client"

/**
 * Bouton « Débrief de Bip (IA) », commun aux 4 jeux du casino.
 * Les chiffres viennent de l'algorithme local du jeu ; le modèle (qwen, côté serveur) les explique.
 * Sans IA (hors ligne, serveur indisponible, chiffre non vérifié), on affiche le débrief local.
 */
import { useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

import type { DemandeDebrief, ReponseDebrief } from "../ia/debrief"

type Etat = { phase: "repos" } | { phase: "attente" } | { phase: "pret"; reponse: ReponseDebrief } | { phase: "erreur" }

export function DebriefIA({ demande, className }: { demande: DemandeDebrief; className?: string }) {
  const [etat, setEtat] = useState<Etat>({ phase: "repos" })
  const annulation = useRef<AbortController | null>(null)
  const cle = JSON.stringify(demande)

  // Les chiffres ont changé (nouveau tour) : l'ancien débrief n'est plus à jour.
  useEffect(() => {
    annulation.current?.abort()
    setEtat({ phase: "repos" })
  }, [cle])
  useEffect(() => () => annulation.current?.abort(), [])

  const demander = async () => {
    annulation.current?.abort()
    const controleur = new AbortController()
    annulation.current = controleur
    setEtat({ phase: "attente" })
    try {
      const res = await fetch("/api/defi-1/debrief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: cle,
        signal: controleur.signal,
      })
      if (!res.ok) throw new Error(String(res.status))
      setEtat({ phase: "pret", reponse: (await res.json()) as ReponseDebrief })
    } catch {
      if (!controleur.signal.aborted) setEtat({ phase: "erreur" })
    }
  }

  return (
    <section aria-label="Débrief de Bip" className={cn("flex flex-col gap-1.5 rounded-lg border border-sky-300/40 bg-sky-950/40 p-2 text-sm", className)}>
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-semibold text-sky-200">🤖 Débrief de Bip (IA)</h4>
        <button
          type="button"
          onClick={demander}
          disabled={etat.phase === "attente"}
          className="rounded-full bg-sky-300 px-3 py-1 text-xs font-bold text-sky-950 hover:bg-sky-200 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none disabled:opacity-60"
        >
          {etat.phase === "attente" ? "Bip réfléchit…" : etat.phase === "pret" ? "Refaire" : "Demander"}
        </button>
      </div>
      <div aria-live="polite" className="flex flex-col gap-1">
        {etat.phase === "repos" && <p className="text-xs text-white/70">Bip explique tes chiffres avec l&apos;IA, sans jamais te dire quoi jouer.</p>}
        {etat.phase === "erreur" && <p className="text-xs text-red-200">Débrief indisponible (connexion). Les conseils locaux ci-dessus restent valables.</p>}
        {etat.phase === "pret" && (
          <>
            <p className="leading-snug">{etat.reponse.texte}</p>
            <p className="text-[0.7rem] text-white/60">
              {etat.reponse.source === "ia" ? "Rédigé par l'IA (qwen), chiffres vérifiés par le serveur" : "Débrief calculé sans IA"}
              {etat.reponse.notice ? ` · ${etat.reponse.notice}` : ""}
            </p>
            <details className="text-[0.7rem] text-white/70">
              <summary className="cursor-pointer">Sur quels chiffres ?</summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {etat.reponse.faits.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <p className="mt-1">Seuls ces chiffres sont envoyés, sans aucune donnée personnelle.</p>
            </details>
          </>
        )}
      </div>
    </section>
  )
}
