"use client"

/** Valeurs réelles du serveur (modèle, limites, état de l'IA), lues à l'affichage : la page de doc est pré-générée. */
import { useEffect, useState } from "react"

import { cn } from "@/lib/utils"

type Infos = {
  configured: boolean
  model: string
  rateLimitPerMin: number
  maxTokens: number
  timeoutSec: number
  maxHistory: number
  maxMessage: number
}

let promesse: Promise<Infos | null> | null = null
const charger = () =>
  (promesse ??= fetch("/api/defi-3/chat")
    .then((r) => (r.ok ? (r.json() as Promise<Infos>) : null))
    .catch(() => null))

function useInfos() {
  const [infos, setInfos] = useState<Infos | null>(null)
  useEffect(() => {
    let vivant = true
    charger().then((i) => vivant && setInfos(i))
    return () => {
      vivant = false
    }
  }, [])
  return infos
}

export function Valeur({ k, repli = "…" }: { k: Exclude<keyof Infos, "configured">; repli?: string }) {
  const infos = useInfos()
  return <>{infos ? String(infos[k]) : repli}</>
}

export function StatutIA() {
  const infos = useInfos()
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground" role="status">
      <span aria-hidden className={cn("size-2 rounded-full", infos?.configured ? "bg-emerald-500" : "bg-amber-500")} />
      {!infos ? "Vérification de l'IA…" : infos.configured ? `IA en ligne : ${infos.model}` : "IA non configurée : mode manuel actif"}
    </span>
  )
}
