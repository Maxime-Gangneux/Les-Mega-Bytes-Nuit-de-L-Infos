/**
 * Page /defis/defi-3 : « Comment marche notre copilote ? » (exigence du défi Copilote Responsable).
 * Les valeurs réelles (modèle, limites, état de l'IA) sont lues côté serveur par <Valeur /> et <StatutIA />.
 */
import {
  ArrowRight,
  Ban,
  Check,
  Cpu,
  Database,
  Gauge,
  Keyboard,
  ListChecks,
  MousePointerClick,
  PhoneCall,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { AvatarBip } from "./components/avatar"
import { BoutonOuvrirCopilote } from "./components/bouton-ouvrir"
import { FIABILITE, RACCOURCI, SCENARIOS_JURY } from "./components/donnees"
import { PastilleFiabilite } from "./components/fiabilite"
import { StatutIA, Valeur } from "./components/infos"
import { BlurFade } from "./components/magicui/blur-fade"
import { BorderBeam } from "./components/magicui/border-beam"
import { PlanMusee } from "./components/plan-musee"

const ETAPES = [
  { titre: "Garde-fous", texte: "Taille max, limite de débit, détection d'injection. Une demande piège s'arrête ici : 0 appel IA." },
  { titre: "Où es-tu ?", texte: "Dans le jeu, Bip sait dans quelle salle tu es et devant quelle œuvre. Sur une page, il lit les éléments balisés (jamais ce que tu tapes)." },
  { titre: "Recherche", texte: "Il cherche dans les fiches du musée et n'envoie au modèle que celles qui comptent." },
  { titre: "Un seul appel IA", texte: "Le modèle répond, et le texte s'affiche mot après mot pendant qu'il l'écrit." },
  { titre: "Contrôle", texte: "Le serveur vérifie les sources, recalcule la fiabilité et filtre les actions sur une liste blanche." },
]

const APPELS = [
  { cas: "Une question", appels: "1" },
  { cas: "La même question dans les 10 minutes (cache)", appels: "0" },
  { cas: "Demande bloquée par un garde-fou", appels: "0" },
  { cas: "Mode sans IA, IA en panne ou quota atteint", appels: "0" },
]

export default function Page() {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(circle,var(--color-border)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent)] bg-[size:18px_18px]"
      />
      <div className="mx-auto flex max-w-5xl flex-col gap-16 px-4 py-14">
        {/* En-tête */}
        <BlurFade>
          <header className="flex flex-col items-start gap-5">
            <Badge variant="outline">Défi Copilote Responsable · École polytechnique de Sousse</Badge>
            <div className="flex items-center gap-4">
              <AvatarBip size={56} />
              <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">Comment marche notre copilote ?</h1>
            </div>
            <p className="max-w-2xl text-lg text-muted-foreground">
              Le copilote, c&apos;est Bip : le petit robot guide du jeu 3D, qui t&apos;aide à{" "}
              <strong className="text-foreground">préparer ta visite</strong> selon ton temps et tes envies. Ce n&apos;est
              pas un chatbot généraliste : il ne parle que du musée, il cite ses sources, et il te dit quand il n&apos;est
              pas sûr.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <BoutonOuvrirCopilote size="lg">
                Discuter avec Bip <kbd className="font-mono text-xs opacity-70">{RACCOURCI}</kbd>
              </BoutonOuvrirCopilote>
              <StatutIA />
            </div>
          </header>
        </BlurFade>

        {/* Parcours d'une question */}
        <Section titre="Le parcours d'une question" sousTitre="Chaque étape s'affiche dans la discussion pendant que Bip travaille.">
          <BlurFade inView>
            <ol className="grid gap-3 md:grid-cols-5">
              {ETAPES.map((e, i) => (
                <li key={e.titre} className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4">
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  <p className="font-medium">{e.titre}</p>
                  <p className="text-sm text-muted-foreground">{e.texte}</p>
                </li>
              ))}
            </ol>
          </BlurFade>
          <p className="flex items-start gap-2 rounded-lg border border-dashed bg-muted/40 p-3 text-sm">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-500" />
            <span>
              <strong>Mode dégradé :</strong> si l&apos;IA ne répond pas (délai de <Valeur k="timeoutSec" repli="15" /> s sans
              un mot, erreur, quota, réponse inutilisable), un second « cerveau » sans IA prend le relais : recherche par
              mots-clés dans les fiches et visite pré-composée. Même format de réponse, avec un bandeau d&apos;information.
              Tu peux aussi l&apos;activer à la main avec « Mode sans IA » dans les réglages de la discussion.
            </span>
          </p>
        </Section>

        {/* Fiche technique */}
        <Section titre="Fiche technique" sousTitre="Ce que demande le défi, en clair.">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="size-4" /> Modèle utilisé
                </CardTitle>
                <CardDescription>Open source, auto-hébergé, appelé uniquement par le serveur.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                <p>
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono">
                    <Valeur k="model" repli="qwen3:32b" />
                  </code>{" "}
                  via Ollama, température 0,5, <Valeur k="maxTokens" repli="800" /> jetons max, réponse affichée au fil de
                  l&apos;eau.
                </p>
                <p className="flex items-start gap-2 text-muted-foreground">
                  <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                  Les identifiants sont dans les variables d&apos;environnement du serveur. Le navigateur ne voit jamais ni
                  clé, ni adresse du modèle, ni consignes.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PhoneCall className="size-4" /> Appels IA par usage
                </CardTitle>
                <CardDescription>Sobre : le compteur est affiché sous chaque réponse.</CardDescription>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <caption className="sr-only">Nombre d&apos;appels au modèle selon la situation</caption>
                  <tbody>
                    {APPELS.map((a) => (
                      <tr key={a.cas} className="border-b last:border-0">
                        <th scope="row" className="py-2 pr-4 text-left font-normal">
                          {a.cas}
                        </th>
                        <td className="py-2 text-right font-mono font-semibold">{a.appels}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                  <Gauge aria-hidden className="size-3.5" />
                  Limite : <Valeur k="rateLimitPerMin" repli="30" /> questions par minute et par visiteur.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="size-4" /> Données envoyées
                </CardTitle>
                <CardDescription>Le minimum utile, rien de personnel.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
                <ul className="flex flex-col gap-1.5">
                  {[
                    "Ta question",
                    "Les derniers échanges de la discussion",
                    "Ton profil : niveau et temps disponible",
                    "La page : éléments balisés et erreurs de saisie",
                  ].map((t) => (
                    <li key={t} className="flex items-start gap-2">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                      {t}
                    </li>
                  ))}
                </ul>
                <ul className="flex flex-col gap-1.5">
                  {[
                    "Les valeurs que tu tapes dans les formulaires",
                    "Ton adresse IP (sert seulement au quota, jamais au modèle)",
                    "Cookies, compte, identité",
                  ].map((t) => (
                    <li key={t} className="flex items-start gap-2 text-muted-foreground">
                      <Ban aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
                      <span>
                        <span className="sr-only">Jamais envoyé : </span>
                        {t}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListChecks className="size-4" /> Fiabilité des réponses
                </CardTitle>
                <CardDescription>Vérifiée par le serveur, pas seulement déclarée par l&apos;IA.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm">
                {(["clear", "blurry", "erased"] as const).map((c) => (
                  <div key={c} className="flex items-start gap-3">
                    <PastilleFiabilite clarity={c} className="shrink-0" />
                    <span className="text-muted-foreground">{FIABILITE[c].explication}</span>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">
                  Si les fiches citées n&apos;existent pas, la réponse passe en « partielle » ; sans aucune fiche, en « aucune
                  source ».
                </p>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* Agir sur l'interface */}
        <Section
          titre="Il ne fait pas que parler : il montre"
          sousTitre="Bip propose des actions, et rien ne se passe sans ton clic."
        >
          <div className="grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-center">
            <ul className="flex flex-col gap-3 text-sm">
              <li className="flex items-start gap-2">
                <MousePointerClick aria-hidden className="mt-0.5 size-4 shrink-0 text-violet-500" />
                <span>
                  Dans le jeu, une réponse peut contenir un bouton <em>Téléporte-moi : Casino Chronos</em>. Bip t&apos;y téléporte, ou
                  marche devant toi jusqu&apos;à l&apos;œuvre (<em>Guide-moi vers</em>). Sur une page, il met l&apos;élément en lumière et le focus clavier suit.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ListChecks aria-hidden className="mt-0.5 size-4 shrink-0 text-violet-500" />
                <span>
                  Liste blanche : montrer, surligner, faire défiler, placer le focus, changer de page (interne). Jamais
                  envoyer un formulaire, jamais cliquer à ta place.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-violet-500" />
                <span>
                  Une cible absente de la page, un lien externe ou un type inconnu sont rejetés par le serveur avant
                  d&apos;arriver chez toi.
                </span>
              </li>
              <li className="text-muted-foreground">
                Le défi Mascotte est désactivé ? Les boutons restent disponibles, en version simple (défilement et
                surbrillance), et la discussion a son propre bouton.
              </li>
            </ul>
            <div className="relative overflow-hidden rounded-2xl border bg-card p-4">
              <BorderBeam size={100} duration={10} colorFrom="#8b5cf6" colorTo="#38bdf8" />
              <p className="mb-3 text-sm font-medium">Aperçu du plan : demande une visite et clique « Me montrer »</p>
              <PlanMusee />
              <BoutonOuvrirCopilote requete={SCENARIOS_JURY[0].requete} envoyer variant="outline" size="sm" className="mt-4">
                Essayer avec « les objets de 2026 en 5 minutes » <ArrowRight />
              </BoutonOuvrirCopilote>
            </div>
          </div>
        </Section>

        {/* Scénarios jury */}
        <Section
          titre="Trois requêtes pour le jury"
          sousTitre="Un clic envoie la requête dans la discussion. Les défis doivent être actifs dans le panneau « Défis » (ils le sont par défaut)."
        >
          <div className="grid gap-4 md:grid-cols-3">
            {SCENARIOS_JURY.map((s, i) => (
              <BlurFade key={s.id} delay={0.06 * i} inView className="h-full">
                <Card className={cn("h-full", s.type === "piege" && "border-dashed")}>
                  <CardHeader>
                    <CardDescription className="flex items-center gap-2">
                      <span className="font-mono text-xs">0{i + 1}</span>
                      {s.titre}
                      {s.type === "piege" && <Badge variant="destructive">piège</Badge>}
                    </CardDescription>
                    <CardTitle className="text-base leading-snug">« {s.requete} »</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between gap-4 text-sm">
                    <p className="text-muted-foreground">
                      <span className="font-medium text-foreground">Attendu : </span>
                      {s.attendu}
                    </p>
                    <BoutonOuvrirCopilote requete={s.requete} envoyer variant={s.type === "piege" ? "outline" : "default"} size="sm" className="self-start">
                      Tester <ArrowRight />
                    </BoutonOuvrirCopilote>
                  </CardContent>
                </Card>
              </BlurFade>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Bonus : active « Mode sans IA » dans les réglages de la discussion et rejoue la requête 1 pour voir le mode
            dégradé.
          </p>
        </Section>

        {/* Limites + accessibilité */}
        <div className="grid gap-6 md:grid-cols-2">
          <Section titre="Limites connues" niveau={3}>
            <ul className="flex flex-col gap-2 text-sm">
              {[
                "Le musée est un jeu : ses planètes, ses œuvres et son casino figé sont fictifs. Bip le rappelle.",
                "Il ne connaît que les fiches du catalogue : tout le reste reçoit « aucune source », même s'il pourrait deviner.",
                "La détection d'injection repose sur des motifs : une formulation très détournée peut passer, mais le modèle n'a de toute façon accès à aucune clé ni action dangereuse.",
                "Le modèle peut se tromper de ton ou résumer maladroitement : la fiabilité et les sources servent à le vérifier.",
                "L'historique est gardé dans ton navigateur et perdu au rechargement.",
              ].map((l) => (
                <li key={l} className="flex items-start gap-2">
                  <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-500" />
                  {l}
                </li>
              ))}
              <li className="flex items-start gap-2">
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-500" />
                <span>
                  Au-delà de <Valeur k="rateLimitPerMin" repli="30" /> questions par minute, bascule en mode manuel.
                </span>
              </li>
            </ul>
          </Section>
          <Section titre="Accessibilité" niveau={3}>
            <ul className="flex flex-col gap-2 text-sm">
              {[
                `${RACCOURCI} ouvre et ferme la discussion depuis n'importe quelle page, Échap la ferme et rend le focus.`,
                "Tout se fait au clavier : suggestions, réglages, envoi, arrêt de la réponse, actions.",
                "Les lecteurs d'écran entendent « Bip réfléchit », puis la réponse complète (pas mot à mot).",
                "La fiabilité est écrite en toutes lettres avec une icône, jamais portée par la couleur seule.",
                "Animations coupées si ton système demande moins de mouvement.",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <Keyboard aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  {t}
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  )
}

function Section({
  titre,
  sousTitre,
  niveau = 2,
  children,
}: {
  titre: string
  sousTitre?: string
  niveau?: 2 | 3
  children: React.ReactNode
}) {
  const H = niveau === 2 ? "h2" : "h3"
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <H className={cn("font-heading font-semibold tracking-tight", niveau === 2 ? "text-2xl" : "text-lg")}>{titre}</H>
        {sousTitre && <p className="text-muted-foreground">{sousTitre}</p>}
        {niveau === 2 && <Separator className="mt-3" />}
      </div>
      {children}
    </section>
  )
}
