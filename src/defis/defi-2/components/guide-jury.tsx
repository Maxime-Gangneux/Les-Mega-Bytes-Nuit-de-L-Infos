/**
 * Guide du jury (exigence de restitution du défi Laser Game Evolution) :
 * comment lancer une partie, et le résumé des actions et séquences cachées.
 * Tout est généré à partir des données du jeu (portes, séquences, accessoires, effets) : il ne peut pas se désynchroniser.
 * Server Component : aucun JavaScript envoyé au navigateur.
 */
import { Badge } from "@/components/ui/badge"

import { ACCESSOIRES } from "../donnees/accessoires"
import { PORTES } from "../donnees/portes"
import { SEQUENCES } from "../donnees/sequences"
import type { EffetPorte, Sequence } from "../donnees/types"
import { EFFETS } from "../moteur/effets/registre"
import { textes } from "../textes"

const THEMES: Record<string, string> = {
  decouverte: "Découverte",
  invention: "Invention",
  hasard: "Hasard",
  collectif: "Collectif",
  aventure: "Aventure",
  oubli: "Oubli",
}

const nomPorte = (id: string) => PORTES.find((p) => p.id === id)?.titre ?? id
const nomEffet = (e: EffetPorte) => EFFETS[e.type]?.nom ?? e.type

/** Traduit un motif de séquence en consigne lisible. */
function decrireMotif(s: Sequence): string {
  const [premier] = s.motif
  if (premier === "@konami") return "Taper le code Konami au clavier : ↑ ↑ ↓ ↓ ← → ← → B A"
  if (premier === "@echo") return "Ouvrir une porte A, une autre porte B, puis de nouveau A"
  if (premier === "@annees-croissantes") return "Ouvrir 3 portes datées de suite, dans l'ordre chronologique"
  return s.motif
    .map((m) => {
      if (m.startsWith("theme:")) return `porte « ${THEMES[m.slice(6)] ?? m.slice(6)} »`
      if (m === "apparence:mystere") return "porte mystère"
      if (m === "points:negatif") return "porte qui fait perdre des points"
      return `« ${nomPorte(m)} »`
    })
    .join(" → ")
}

function recompense(s: Sequence): string {
  const effets = s.effets.map((e) => (e.duree ? `${nomEffet(e)} (${e.duree} s)` : nomEffet(e)))
  return [`+${s.points} points`, ...effets].join(" · ")
}

/** Une section repliable, accessible au clavier sans JavaScript. */
function Section({ titre, children, ouvert = false }: { titre: string; children: React.ReactNode; ouvert?: boolean }) {
  return (
    <details open={ouvert} className="group rounded-lg border bg-card">
      <summary className="cursor-pointer list-none px-4 py-3 font-medium select-none marker:hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <span aria-hidden className="mr-2 inline-block transition-transform group-open:rotate-90">
          ›
        </span>
        {titre}
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4 text-sm">{children}</div>
    </details>
  )
}

export function GuideJury() {
  const portesEvolutives = PORTES.filter((p) => p.variantes.length > 1)
  const portesTrompeuses = PORTES.filter((p) => p.apparence !== "claire")

  return (
    <section aria-labelledby="guide-jury-titre" className="flex flex-col gap-2">
      <h2 id="guide-jury-titre" className="text-lg font-semibold">
        Aide et guide du jury
      </h2>

      <Section titre="Lancer une partie en 30 secondes" ouvert>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Saisis un pseudo (pas ton vrai nom), choisis le mode « Classique » puis « Jouer ».</li>
          <li>
            Bouge avec ZQSD, WASD ou les flèches, vise à la souris, tire au clic ou avec Espace. E utilise
            l&apos;accessoire.
          </li>
          <li>Ramasse les 3 fragments de la salle, puis trouve la sortie avant la fin du chrono.</li>
          <li>Entre deux salles, choisis une porte avec 1, 2 ou 3 : c&apos;est là que tout peut changer.</li>
        </ol>
        <p className="text-muted-foreground">
          Le jeu existe aussi dans le musée 3D de l&apos;accueil : la télé de la salle de surveillance lance une partie.
        </p>
      </Section>

      <Section titre="Modes de jeu et classements">
        <ul className="space-y-1">
          {Object.values(textes.modes).map((m) => (
            <li key={m.nom}>
              <strong>{m.nom}</strong> : {m.description}
            </li>
          ))}
        </ul>
        <p>
          Classements serveur (avec repli dans le navigateur) sur {Object.keys(textes.criteres).length} critères :{" "}
          {Object.values(textes.criteres).join(", ")}.
        </p>
        <p>
          <strong>Vue visiteur</strong> : pendant une partie, « Copier le lien spectateur » donne une adresse que tes amis
          ouvrent pour suivre ta progression en direct.
        </p>
      </Section>

      <Section titre={`Séquences cachées (${SEQUENCES.length})`}>
        <p className="text-muted-foreground">
          Une séquence se déclenche quand les dernières portes ouvertes suivent le motif.
        </p>
        <ul className="flex flex-col gap-2">
          {SEQUENCES.map((s) => (
            <li key={s.id} className="rounded-md border p-3">
              <p className="font-medium">{s.nom}</p>
              <p>{decrireMotif(s)}</p>
              <p className="text-muted-foreground">Récompense : {recompense(s)}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section titre={`Portes qui changent avec le temps (${portesEvolutives.length} sur ${PORTES.length})`}>
        <p className="text-muted-foreground">
          Une même porte n&apos;a pas toujours le même effet : il change après un nombre de portes, un temps de jeu ou une
          séquence. {portesTrompeuses.length} portes sont « mystère » ou trompeuses : leur apparence ne révèle rien.
        </p>
        <ul className="flex flex-col gap-2">
          {portesEvolutives.map((p) => (
            <li key={p.id} className="rounded-md border p-3">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {p.titre}
                {p.apparence !== "claire" && <Badge variant="secondary">{p.apparence}</Badge>}
              </p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                {p.variantes.map((v, i) => {
                  const quand = v.condition?.apresPortes
                    ? `après ${v.condition.apresPortes} portes`
                    : v.condition?.apresSecondes
                      ? `après ${v.condition.apresSecondes} s`
                      : v.condition?.apresSequence
                        ? `après la séquence ${v.condition.apresSequence}`
                        : "au début"
                  const effets = v.effets.map(nomEffet)
                  if (v.accessoire) effets.push(`accessoire ${ACCESSOIRES[v.accessoire as keyof typeof ACCESSOIRES]?.nom ?? v.accessoire}`)
                  return (
                    <li key={i}>
                      {quand} : {v.points > 0 ? "+" : ""}
                      {v.points} points{effets.length > 0 && ` · ${effets.join(", ")}`}
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      <Section titre="Accessoires, tirs et murs">
        <ul className="space-y-1">
          {Object.values(ACCESSOIRES).map((a) => (
            <li key={a.nom}>
              <strong>{a.nom}</strong> : {a.description}
            </li>
          ))}
        </ul>
        <p>{textes.instructions}</p>
      </Section>

      <Section titre="Pour aller vite pendant l'évaluation">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Ajoute <code className="rounded bg-muted px-1">?debug=1</code> à l&apos;adresse : panneau d&apos;auto-tests
            (portes, séquences, effets) et essai d&apos;endurance.
          </li>
          <li>Le « Dédale textuel » (bouton en haut) rejoue le labyrinthe en texte, entièrement au clavier.</li>
          <li>La bande son est synthétisée par le navigateur : aucun fichier audio, rien de soumis à des droits.</li>
        </ul>
      </Section>
    </section>
  )
}
