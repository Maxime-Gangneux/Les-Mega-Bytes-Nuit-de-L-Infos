"use client"

/** Fenêtre « Conseiller IA » : avenir simulé de la mise choisie, habitudes du joueur, débrief de Bip. */
import { useMemo } from "react"

import { DebriefIA } from "../../components/debrief-ia"
import type { Signal } from "../../ia/debrief"
import { PROFILS } from "../data/profils"
import { graineAleatoire, mulberry32 } from "../lib/aleatoire"
import { chiffresDebrief, observerJoueur, projeterAvenir } from "../lib/conseiller"
import { analyser } from "../lib/retour"
import type { LigneHistorique } from "../lib/stockage"
import type { ProfilId } from "../types"

const pct = (v: number) => v.toLocaleString("fr-FR", { style: "percent", maximumFractionDigits: 1 })
const jetons = (v: number) => Math.round(v).toLocaleString("fr-FR")

type Props = { profil: ProfilId; mise: number; solde: number; historique: readonly LigneHistorique[]; surFermer: () => void }

export function Conseiller({ profil, mise, solde, historique: historiqueBrut, surFermer }: Props) {
  // L'historique est relu du stockage à chaque rendu : on ne recalcule que s'il a vraiment changé.
  const cleHistorique = JSON.stringify(historiqueBrut)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const historique = useMemo(() => historiqueBrut, [cleHistorique])
  const stats = useMemo(() => analyser(PROFILS[profil]), [profil])
  // 2000 sessions × 100 tours sur la loi exacte : quelques millisecondes, recalculé si la mise ou le solde change.
  const avenir = useMemo(() => projeterAvenir(profil, mise, solde, mulberry32(graineAleatoire())), [profil, mise, solde])
  const remarques = useMemo(
    () => observerJoueur(historique, { profil, mise, solde, retour: stats.retour, tauxGain: stats.tauxGain }),
    [historique, profil, mise, solde, stats],
  )
  const signaux = remarques.map((r) => r.id).filter((id): id is Signal => id !== "bilan" && id !== "serie")
  const demande = useMemo(
    () => ({ jeu: "machine-a-sous" as const, chiffres: chiffresDebrief(historique, avenir, stats.retour), signaux }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [historique, avenir, stats.retour, signaux.join()],
  )

  return (
    <div role="dialog" aria-label="Conseiller IA" className="absolute inset-0 z-30 flex flex-col gap-3 overflow-auto bg-[#12061f]/97 p-4 text-xs text-white/85 @2xl:text-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-black text-amber-200">🤖 Conseiller IA</h3>
        <button type="button" onClick={surFermer} className="rounded-full bg-amber-400 px-4 py-1.5 font-black text-black focus-visible:ring-2 focus-visible:ring-white">
          Jouer ▶
        </button>
      </div>
      <p>Je suis un algorithme de statistiques, pas un devin : je ne connais pas le prochain tour. Je te montre ce que vaut vraiment ta mise.</p>

      <section aria-labelledby="conseiller-avenir" className="flex flex-col gap-1">
        <h4 id="conseiller-avenir" className="font-semibold text-amber-300">
          Si tu joues {avenir?.tours ?? 100} tours à {mise} jetons ({PROFILS[profil].nom})
        </h4>
        {avenir ? (
          <ul className="list-disc space-y-1 pl-5">
            <li>
              {pct(avenir.tauxGain)} des tours rapportent plus que la mise (calcul exact sur les 8000 arrêts possibles).
            </li>
            <li>
              Perte moyenne : {jetons(avenir.perteMoyenneTour)} jetons par tour (retour {pct(avenir.retour)}).
            </li>
            <li>
              {pct(avenir.chanceBenefice)} de chances de finir en bénéfice, {pct(avenir.chanceRuine)} de vider ton solde avant la fin, solde
              médian {jetons(avenir.soldeMedian)} (au lieu de {jetons(solde)}).
            </li>
            <li className="text-white/60">Estimé sur {jetons(avenir.sessions)} sessions simulées avec la vraie table des gains.</li>
          </ul>
        ) : (
          <p className="text-white/70">Solde trop bas pour cette mise : recharge ou choisis une mise plus petite.</p>
        )}
      </section>

      <section aria-labelledby="conseiller-habitudes" className="flex flex-col gap-1">
        <h4 id="conseiller-habitudes" className="font-semibold text-amber-300">
          Ce que j&apos;observe
        </h4>
        {remarques.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5">
            {remarques.map((r) => (
              <li key={r.id}>{r.texte}</li>
            ))}
          </ul>
        ) : (
          <p className="text-white/70">Joue quelques tours : j&apos;analyserai tes habitudes (mises après une perte, tapis, « presque gagné »).</p>
        )}
      </section>

      <DebriefIA demande={demande} />
      <p className="text-[0.7rem] text-white/60">Calculs faits dans ton navigateur ; seul le débrief envoie des chiffres anonymes au serveur.</p>
    </div>
  )
}
