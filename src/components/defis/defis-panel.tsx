"use client"

/**
 * Panneau flottant permettant à chaque visiteur d'activer / désactiver les défis.
 * ⚠️ FICHIER COMMUN.
 */
import { SlidersHorizontal } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { useDefis } from "@/lib/defis/store"

export function DefisPanel() {
  const { defis, isActif, setActif, reset } = useDefis()
  const nbActifs = defis.filter((d) => isActif(d.id)).length

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="lg" className="fixed bottom-4 left-4 z-50 shadow-lg" aria-label="Gérer les défis">
          <SlidersHorizontal />
          Défis
          <Badge variant="secondary">
            {nbActifs}/{defis.length}
          </Badge>
        </Button>
      </SheetTrigger>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>Défis</SheetTitle>
          <SheetDescription>
            Activez ou désactivez chaque défi. Ce choix est enregistré dans votre navigateur uniquement.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4">
          {defis.map((d, i) => (
            <div key={d.id} className="flex flex-col gap-4">
              {i > 0 && <Separator />}
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`defi-${d.id}`}>{d.nom}</Label>
                  <p className="text-sm text-muted-foreground">{d.description}</p>
                  {d.entreprise && <p className="text-xs text-muted-foreground">Proposé par {d.entreprise}</p>}
                </div>
                <Switch
                  id={`defi-${d.id}`}
                  checked={isActif(d.id)}
                  onCheckedChange={(v) => setActif(d.id, v)}
                />
              </div>
            </div>
          ))}
        </div>
        <SheetFooter>
          <Button variant="outline" onClick={reset}>
            Réinitialiser
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
