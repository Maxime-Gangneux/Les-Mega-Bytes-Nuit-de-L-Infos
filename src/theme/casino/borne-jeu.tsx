"use client"

/**
 * Écran d'une borne du Casino Chronos : un jeu du défi 1 en plein écran.
 * Dans la scène 3D, cette page est projetée sur l'écran de la machine (iframe) et prévient la scène (postMessage)
 * quand elle est prête, à la fin de chaque partie et quand le joueur quitte la borne.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"

import { DefiGate } from "@/components/defis/defi-gate"
import { Button } from "@/components/ui/button"
import { TrouNoir } from "@/defis/defi-1/jeu1_black_hole"
import { Roulette } from "@/defis/defi-1/jeu4_roulette"
import { MachineASous } from "@/defis/defi-1/jeu5_machine_a_sous/machine-a-sous"
import { JeuTele } from "@/defis/defi-2/components/jeu-tele"
import { cn } from "@/lib/utils"

import { BORNES, type BorneId, type MessageBorne } from "./bornes"
import { CourseBorne } from "./course/course-borne"

/** Un message sans son en-tête (`source`, `jeu`), ajouté à l'envoi. */
type Envoi = MessageBorne extends infer M ? (M extends MessageBorne ? Omit<M, "source" | "jeu"> : never) : never

function dansLaScene() {
  return typeof window !== "undefined" && window.parent !== window
}

const sansAbonnement = () => () => {}

const focaliserJeu = () => document.querySelector<HTMLElement>("[data-borne-jeu] [tabindex]")?.focus({ preventScroll: true })

export function BorneJeu({ jeu }: { jeu: BorneId }) {
  const router = useRouter()
  const borne = BORNES[jeu]
  // Dans la scène 3D, la page est l'écran même de la machine : pas d'en-tête, la scène gère la sortie.
  // null tant qu'on ne sait pas (rendu serveur, hydratation) : on ne lance rien avant de savoir
  const embarquee = useSyncExternalStore<boolean | null>(sansAbonnement, dansLaScene, () => null)
  // Dans la scène, le jeu n'est lancé que quand le visiteur s'installe : la page préchargée ne consomme rien
  const [activeParScene, setActiveParScene] = useState(false)
  const lance = embarquee === false || activeParScene

  const envoyer = useCallback(
    (message: Envoi) => {
      if (!dansLaScene()) return
      // Aucune donnée sensible : la scène 3D vérifie elle-même l'origine du message.
      window.parent.postMessage({ source: "ndi-borne", jeu, ...message }, "*")
    },
    [jeu],
  )

  const quitter = useCallback(() => {
    if (dansLaScene()) envoyer({ type: "quitter" })
    else router.push("/")
  }, [envoyer, router])

  // Messages de la scène : lancer le jeu, le mettre en veille, lui donner le clavier.
  // Le clavier va directement au jeu (Espace, Entrée… sans cliquer d'abord), seulement quand le joueur
  // s'installe : sinon la borne volerait le clavier au visiteur.
  useEffect(() => {
    envoyer({ type: "chargee" })
    const surMessage = (e: MessageEvent) => {
      if (e.source !== window.parent || e.data?.source !== "ndi-scene") return
      if (e.data.type === "activer") setActiveParScene(true)
      else if (e.data.type === "veille") setActiveParScene(false)
      else if (e.data.type === "focus") focaliserJeu()
    }
    window.addEventListener("message", surMessage)
    return () => window.removeEventListener("message", surMessage)
  }, [envoyer])

  // Jeu lancé : on prévient la scène, et hors de la scène le clavier va au jeu tout de suite
  useEffect(() => {
    if (!lance) return
    envoyer({ type: "prete" })
    const minuterie = embarquee ? 0 : window.setTimeout(focaliserJeu, 50)
    return () => window.clearTimeout(minuterie)
  }, [lance, embarquee, envoyer])

  // Échap quitte la borne, sauf si une fenêtre du jeu (règles, coach…) est ouverte : elle se ferme d'abord.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.repeat || !lance) return
      const fenetre = document.querySelector('[data-borne-jeu] [role="dialog"]')
      if (fenetre) {
        // Si le jeu n'a pas le focus, il ne verra pas la touche : on ferme sa fenêtre nous-mêmes
        if (e.target === document.body) fenetre.querySelector<HTMLButtonElement>('button[aria-label="Fermer"]')?.click()
        return
      }
      quitter()
    }
    window.addEventListener("keydown", surTouche, true)
    return () => window.removeEventListener("keydown", surTouche, true)
  }, [quitter, lance])

  const props = {
    className: "h-full w-full",
    onQuitter: quitter,
    onPartieTerminee: (r: { gagne: boolean; variationJetons: number }) =>
      envoyer({ type: "partie", gagne: r.gagne, variationJetons: r.variationJetons }),
  }

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#0b0620] text-white">
      <header hidden={embarquee !== false} className="flex shrink-0 items-center gap-3 border-b border-fuchsia-400/30 bg-[#140c2b] px-3 py-2 shadow-[0_0_24px_rgba(255,63,164,0.25)]">
        <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-fuchsia-400 shadow-[0_0_10px_#ff3fa4]" />
        <div className="mr-auto min-w-0">
          <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-cyan-300/80 uppercase">Casino Chronos · Borne</p>
          <h1 className="truncate font-heading text-lg leading-tight font-extrabold">{borne.titre}</h1>
        </div>
        <Button type="button" size="sm" variant="secondary" onClick={quitter} className="gap-2">
          <LogOut aria-hidden />
          Quitter la borne
          <kbd className="hidden rounded bg-black/15 px-1.5 text-[0.7rem] font-bold sm:inline">Échap</kbd>
        </Button>
      </header>

      <main
        data-borne-jeu
        className={cn(
          // Habillage commun des quatre bornes : même fond de salle, même liseré néon, jeu en plein écran
          "relative min-h-0 flex-1 overflow-hidden shadow-[inset_0_0_0_1px_rgba(255,63,164,0.35)]",
          (jeu === "trou-noir" || jeu === "roulette") && "bg-neutral-950",
        )}
      >
        <DefiGate
          id={jeu === "laser-game" ? "defi-2" : "defi-1"}
          fallback={
            <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
              <p className="font-heading text-2xl font-bold">Borne hors service</p>
              <p className="max-w-md text-white/70">
                Ce jeu appartient à un défi désactivé pour l&apos;instant. Réactivez-le depuis le panneau « Défis » pour jouer.
              </p>
              <Button type="button" variant="secondary" onClick={quitter}>
                Retour au casino
              </Button>
            </div>
          }
        >
          {lance && (
            <>
              {jeu === "trou-noir" && <TrouNoir {...props} />}
              {jeu === "course-agent" && <CourseBorne {...props} />}
              {jeu === "roulette" && <Roulette {...props} />}
              {jeu === "machine-a-sous" && <MachineASous {...props} />}
              {jeu === "laser-game" && <JeuTele />}
            </>
          )}
        </DefiGate>
      </main>
    </div>
  )
}
