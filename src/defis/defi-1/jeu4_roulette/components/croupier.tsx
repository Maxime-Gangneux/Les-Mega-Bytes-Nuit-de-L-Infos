"use client"

/** Contenu de la fenêtre « Croupier IA » : avenir simulé de la grille posée, et observations sur les habitudes du joueur. */
import { useMemo } from "react"

import { DebriefIA } from "../../components/debrief-ia"
import { creerAlea, graineSecurisee } from "../lib/aleatoire"
import { observerJoueur, resumerPourDebrief, RETOUR_THEORIQUE, simulerAvenir } from "../lib/croupier"
import { formaterJetons, formaterPourcentage } from "../lib/format"
import type { Mise } from "../lib/mises"
import { useTirages } from "../lib/stockage"

export function Croupier({ mises, solde }: { mises: readonly Mise[]; solde: number }) {
  const tirages = useTirages()
  // Recalculé seulement quand la grille ou le solde change (≈ 250 000 tours simulés, quelques dizaines de ms).
  const avenir = useMemo(() => simulerAvenir(mises, solde, creerAlea(graineSecurisee())), [mises, solde])
  const remarques = useMemo(() => observerJoueur(tirages), [tirages])
  const demande = useMemo(() => ({ jeu: "roulette" as const, ...resumerPourDebrief(tirages, avenir, remarques) }), [tirages, avenir, remarques])

  return (
    <div className="flex flex-col gap-3">
      <p className="text-white/80">
        Je suis un algorithme de statistiques, pas un devin : je ne connais pas le prochain numéro. Je vous montre ce que
        valent vraiment vos mises.
      </p>

      <section aria-labelledby="croupier-avenir" className="flex flex-col gap-1">
        <h4 id="croupier-avenir" className="font-semibold text-amber-300">
          L&apos;avenir de votre grille
        </h4>
        {avenir ? (
          <ul className="list-disc space-y-1 pl-5">
            <li>À chaque tour : {formaterPourcentage(avenir.chanceTour)} de chances de gagner au moins une mise.</li>
            <li>
              Perte moyenne : {formaterJetons(Math.round(avenir.perteMoyenneTour))} jetons par tour (retour{" "}
              {formaterPourcentage(RETOUR_THEORIQUE)}).
            </li>
            <li>
              Si vous la rejouez {avenir.tours} fois : {formaterPourcentage(avenir.chanceBenefice)} de finir en bénéfice,{" "}
              {formaterPourcentage(avenir.chanceRuine)} de ne plus pouvoir la payer avant la fin, solde médian{" "}
              {formaterJetons(avenir.soldeMedian)} (au lieu de {formaterJetons(solde)}).
            </li>
            <li className="text-white/60">Estimé sur {formaterJetons(avenir.sessions)} parties simulées avec le vrai tirage.</li>
          </ul>
        ) : (
          <p className="text-white/70">Posez des jetons sur le tapis : je simule ce que donnerait votre grille.</p>
        )}
      </section>

      <section aria-labelledby="croupier-habitudes" className="flex flex-col gap-1">
        <h4 id="croupier-habitudes" className="font-semibold text-amber-300">
          Ce que j&apos;observe
        </h4>
        {remarques.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5">
            {remarques.map((r) => (
              <li key={r.id}>{r.texte}</li>
            ))}
          </ul>
        ) : (
          <p className="text-white/70">Jouez quelques tours : j&apos;analyserai vos habitudes (séries, martingale, bilan).</p>
        )}
      </section>

      <DebriefIA demande={demande} />

      <p className="text-xs text-white/60">Analyse faite dans votre navigateur ; votre historique ne quitte pas l&apos;appareil.</p>
    </div>
  )
}
