"use client"

/** Parties interactives de la page du défi 4 : zone de test (formulaire d'exemple) et aperçu des poses de Mnémo. */
import { CircleCheck, RotateCcw } from "lucide-react"
import { useState } from "react"

import { Constellation } from "@/components/dots/constellation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { emitDots } from "@/lib/dots/bus"
import type { PetPose } from "../engine/rules"

/**
 * Formulaire d'exemple pour déclencher les réactions de Mnémo (erreur, réussite, inactivité).
 * Il est validé par le navigateur : rien n'est envoyé à un serveur. Les vrais formulaires du site
 * sont surveillés de la même façon, sans rien à coder.
 */
export function ZoneDeTest() {
  const [ok, setOk] = useState(false)

  if (ok) {
    return (
      <div className="flex flex-col items-start gap-3 py-4" role="status">
        <CircleCheck aria-hidden className="size-7 text-emerald-500" />
        <p className="font-medium">Formulaire valide : Mnémo a vu la réussite.</p>
        <p className="text-sm text-muted-foreground">Rien n&apos;a été envoyé : c&apos;est une zone de test.</p>
        <Button variant="outline" size="sm" onClick={() => setOk(false)}>
          <RotateCcw /> Recommencer
        </Button>
      </div>
    )
  }

  return (
    <form
      data-dots-id="zone-test"
      data-dots-label="Formulaire de test"
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        setOk(true)
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="zt-prenom">Prénom</Label>
          <Input id="zt-prenom" name="prenom" required autoComplete="given-name" data-dots-id="zone-test.prenom" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="zt-email">E-mail</Label>
          <Input id="zt-email" name="email" type="email" required autoComplete="email" data-dots-id="zone-test.email" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="zt-message">Message (10 caractères minimum)</Label>
        <Textarea id="zt-message" name="message" required minLength={10} rows={3} data-dots-id="zone-test.message" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Envoyer le test</Button>
        <Button type="button" variant="ghost" onClick={() => emitDots("dots:evenement", { type: "reussite", defi: "defi-4" })}>
          Simuler la réussite d&apos;un autre défi
        </Button>
      </div>
    </form>
  )
}

const POSES: { pose: PetPose; libelle: string }[] = [
  { pose: "idle", libelle: "Repos" },
  { pose: "talk", libelle: "Parle" },
  { pose: "think", libelle: "Réfléchit" },
  { pose: "alert", libelle: "Erreur" },
  { pose: "point", libelle: "Montre" },
  { pose: "celebrate", libelle: "Réussite" },
  { pose: "listen", libelle: "Écoute" },
  { pose: "fade", libelle: "Rien trouvé" },
  { pose: "sleep", libelle: "Muet" },
]

/** Aperçu des humeurs de Mnémo (micro-interactions). */
export function ApercuPoses() {
  const [pose, setPose] = useState<PetPose>("idle")
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-full bg-gradient-to-br from-slate-900 to-indigo-950 p-3 shadow-xl ring-1 ring-white/10">
        <Constellation pose={pose} size={120} />
      </div>
      <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Choisir une humeur de Mnémo">
        {POSES.map((p) => (
          <Button key={p.pose} size="sm" variant={pose === p.pose ? "default" : "outline"} aria-pressed={pose === p.pose} onClick={() => setPose(p.pose)}>
            {p.libelle}
          </Button>
        ))}
      </div>
    </div>
  )
}
