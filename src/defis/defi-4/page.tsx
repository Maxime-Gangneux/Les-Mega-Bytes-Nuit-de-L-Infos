/**
 * Page /defis/defi-4 : Bip, mascotte d'interface (défi CESI Arras).
 * Sert de terrain de test pour le jury, de page de réglages et de « README visuel ».
 */
import { AlarmClock, CircleAlert, Footprints, Keyboard, MessagesSquare, PartyPopper, SlidersHorizontal } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ReglagesMnemo } from "./components/controls"
import { ApercuPoses, ZoneDeTest } from "./components/demo"
import { BlurFade } from "./components/magicui/blur-fade"
import { BorderBeam } from "./components/magicui/border-beam"

const SITUATIONS = [
  {
    Icon: Footprints,
    titre: "Arrivée sur une page",
    texte: "Il commente la page où tu arrives.",
    test: "Clique sur un lien du menu (réglage « Équilibrée » ou plus).",
  },
  {
    Icon: CircleAlert,
    titre: "Erreur de saisie",
    texte: "Il explique précisément ce qui bloque et te montre le champ : focus + halo.",
    test: "Clique « Envoyer le test » avec le formulaire vide.",
  },
  {
    Icon: PartyPopper,
    titre: "Réussite",
    texte: "Il sautille et se rallume d'un point.",
    test: "Remplis le formulaire correctement et envoie-le.",
  },
  {
    Icon: AlarmClock,
    titre: "Inactivité",
    texte: "Il te guide vers le champ qui reste, ou propose de discuter.",
    test: "Remplis un champ puis ne touche à rien environ 30 s.",
  },
  {
    Icon: MessagesSquare,
    titre: "Discussion (avec le copilote)",
    texte: "Clique sur lui : il réfléchit pendant qu'il cherche, puis te montre les salles.",
    test: "Clique sur Bip ou tape Alt+A, puis pose une question.",
  },
]

/** Les mêmes situations, sur l'accueil (jeu 3D) : c'est le Bip du jeu qui parle, avec les mêmes réglages. */
const SITUATIONS_JEU = [
  { titre: "Arrivée dans une salle", texte: "Il présente la salle la première fois, puis la salue au retour (dès « Équilibrée »)." },
  { titre: "Blocage", texte: "Plus de jetons : il t'emmène à la caissière. Borne éteinte : il dit quel défi activer, et où." },
  { titre: "Réussite", texte: "Partie gagnée, jackpot, salle terminée : il te félicite (dès « Discrète »)." },
  { titre: "Hésitation", texte: "Tu ne bouges plus (≈ 30 s en « Équilibrée ») : il t'indique le prochain objet à voir." },
]

export default function Page() {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(circle,var(--color-border)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent)] bg-[size:18px_18px]"
      />
      <div className="mx-auto flex max-w-5xl flex-col gap-16 px-4 py-14">
        <BlurFade>
          <header className="grid items-center gap-8 md:grid-cols-[1.2fr_1fr]">
            <div className="flex flex-col items-start gap-5">
              <Badge variant="outline">Défi CESI Arras · Mascotte d&apos;interface</Badge>
              <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
                Bip, le robot guide qui te suit partout
              </h1>
              <p className="text-lg text-muted-foreground">
                Dans le jeu, Bip marche à côté de toi dans le Musée des Étoiles. Sur les autres pages, il te suit sous la
                forme de son visage-écran : il connaît le musée, t&apos;aide quand ça coince, et <strong className="text-foreground">se tait quand tu le demandes</strong>.
                Ses réactions sont des règles écrites à la main. Quand le défi Copilote est actif, c&apos;est aussi lui qui
                discute avec toi : clique dessus.
              </p>
              <p className="text-sm text-muted-foreground">Il est en bas à droite.</p>
            </div>
            <Card className="relative overflow-hidden">
              <BorderBeam size={90} duration={8} colorFrom="#38bdf8" colorTo="#8b5cf6" />
              <CardHeader>
                <CardTitle className="text-base">Ses humeurs</CardTitle>
                <CardDescription>Chaque situation change son visage.</CardDescription>
              </CardHeader>
              <CardContent>
                <ApercuPoses />
              </CardContent>
            </Card>
          </header>
        </BlurFade>

        <Section titre="Le tester en 3 minutes" sousTitre="Le scénario du jury, dans l'ordre.">
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SITUATIONS.map(({ Icon, titre, texte, test }, i) => (
              <li key={titre} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
                <div className="flex items-center justify-between">
                  <Icon aria-hidden className="size-5 text-sky-500" />
                  <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                </div>
                <p className="font-medium">{titre}</p>
                <p className="text-sm text-muted-foreground">{texte}</p>
                <p className="mt-auto rounded-md bg-muted px-2 py-1.5 text-xs">
                  <span className="font-medium">Test : </span>
                  {test}
                </p>
              </li>
            ))}
          </ol>
        </Section>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Zone de test</CardTitle>
              <CardDescription>
                Un formulaire d&apos;exemple pour voir Bip réagir : envoie-le vide, mets un e-mail sans @, ou laisse-le à
                moitié rempli. Les vrais formulaires du site sont surveillés de la même façon.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ZoneDeTest />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SlidersHorizontal className="size-4" /> Réglages
              </CardTitle>
              <CardDescription>Les mêmes que dans son popover. Recharge la page : ils sont gardés.</CardDescription>
            </CardHeader>
            <CardContent>
              <ReglagesMnemo />
            </CardContent>
          </Card>
        </div>

        <Section
          titre="Dans le jeu 3D de l'accueil"
          sousTitre="Sur l'accueil, c'est le robot du jeu qui parle. Il suit les mêmes réglages : curseur, muet, réduit, mode Clippy."
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SITUATIONS_JEU.map((s) => (
              <div key={s.titre} className="flex flex-col gap-1.5 rounded-xl border bg-card p-4">
                <p className="font-medium">{s.titre}</p>
                <p className="text-sm text-muted-foreground">{s.texte}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            En muet ou réduit, il ne parle plus de lui-même, mais il répond toujours si tu lui parles (E, T).{" "}
            <kbd className="rounded border px-1 font-mono text-xs">Alt</kbd>+<kbd className="rounded border px-1 font-mono text-xs">M</kbd>{" "}
            marche aussi dans le jeu, et le menu pause (Échap) rappelle où sont les réglages.
          </p>
        </Section>

        <div className="grid gap-6 md:grid-cols-2">
          <Section titre="Avec le copilote" niveau={3}>
            <div className="flex flex-col gap-3 text-sm">
              <p>
                La mascotte et le copilote sont deux défis, mais un seul personnage, Bip : un clic sur lui ouvre la discussion,
                et il se met à réfléchir ou à parler selon ce qui s&apos;y passe. Sur une page, quand le copilote propose
                « Me montrer », c&apos;est lui qui met l&apos;élément en lumière ; dans le jeu 3D, c&apos;est le Bip du jeu qui
                t&apos;emmène.
              </p>
              <p className="text-muted-foreground">
                Les deux défis ne s&apos;importent jamais : ils se parlent par un petit bus d&apos;événements commun
                (<code className="font-mono">src/lib/dots</code>). Bip ne voit que les éléments balisés{" "}
                <code className="font-mono">data-dots-id</code>, jamais ce que tu tapes. Désactive l&apos;un des deux dans le
                panneau « Défis » : l&apos;autre continue de fonctionner seul.
              </p>
            </div>
          </Section>
          <Section titre="Accessibilité" niveau={3}>
            <ul className="flex flex-col gap-2 text-sm">
              {[
                "Tout au clavier : Alt+M réduit ou rappelle, Alt+A ouvre la discussion, Échap ferme la bulle.",
                "Rien ne dépend du son : chaque réaction est un texte, annoncé aux lecteurs d'écran.",
                "« Me montrer » déplace aussi le focus clavier, pas seulement un halo.",
                "prefers-reduced-motion : Bip devient une image fixe et le halo apparaît sans trajet.",
                "Il ne vole jamais le focus de lui-même : il propose, tu cliques.",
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
        <H className={niveau === 2 ? "font-heading text-2xl font-semibold tracking-tight" : "font-heading text-lg font-semibold"}>
          {titre}
        </H>
        {sousTitre && <p className="text-muted-foreground">{sousTitre}</p>}
        {niveau === 2 && <Separator className="mt-3" />}
      </div>
      {children}
    </section>
  )
}
