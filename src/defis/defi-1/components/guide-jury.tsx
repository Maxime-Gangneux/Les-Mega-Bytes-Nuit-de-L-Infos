/**
 * Guide du jury CGI, affiché sur /defis/defi-1 : il reprend les 5 points demandés dans le mail de restitution
 * (où et comment, mécanique et valeur, IA, références casino, lancement).
 * Server Component, sections repliables natives (clavier et lecteur d'écran sans JavaScript).
 */
const JEUX = [
  {
    nom: "Black Hole Crash",
    mecanique: "Crash : le multiplicateur monte, il faut encaisser avant l'effondrement du trou noir.",
    valeur: "Comprendre qu'attendre rapporte plus mais réussit moins souvent (×2 : 47,5 % ; ×10 : 9,5 %).",
    ia: "Coach : il analyse vos 20 dernières manches (seuil moyen, prise de risque après une perte) et l'explique avec les vraies probabilités. Il ne prédit jamais l'effondrement.",
  },
  {
    nom: "Course de l'IA",
    mecanique: "Course hippique à cotes : six chevaux qui portent le nom d'œuvres du musée (Joconde Express, Le Penseur…).",
    valeur: "Voir qu'une cote n'est qu'une probabilité estimée, et qu'un favori perd souvent.",
    ia: "Cotes calculées par 5 000 simulations Monte-Carlo dans un Web Worker, avec le même simulateur que la vraie course. Les jockeys rivaux s'adaptent à vos paris passés (œil 👁 sur les chevaux que vous jouez souvent), jamais au pari en cours.",
  },
  {
    nom: "Roulette",
    mecanique: "Roulette américaine 3D : jetons glissés sur le tapis, bille physique, jeton jeté sur la roue, tape sur la roulette.",
    valeur: "Comprendre que chaque tour est indépendant et ce que coûtent vraiment ses mises sur la durée.",
    ia: "Croupier IA (bouton dans le jeu) : il simule 5 000 fois l'avenir de votre grille sur 50 tours (chance de bénéfice, risque de ruine, solde médian) et repère le biais du joueur, la martingale et votre bilan réel face à la théorie.",
  },
  {
    nom: "Musée Jackpot",
    mecanique: "Machine à sous à 3 rouleaux dont les symboles sont des trésors du musée, modes Normal et Booster.",
    valeur: "Ressentir la variance : beaucoup de petits tours, de rares gros lots, un retour d'environ 95 %.",
    ia: "Conseiller IA (bouton 🤖) : loi exacte des gains sur les 8 000 arrêts, 2 000 simulations des 100 prochains tours à votre mise (bénéfice, ruine, solde médian), et repérage de la poursuite des pertes, du tapis et des « presque gagnés ».",
  },
] as const

const REFERENCES = [
  "Le Casino Chronos du musée 3D, figé à 23:59:59 au moment exact d'un jackpot (joueurs, caissière et vigile immobiles).",
  "Coffre crochetable derrière la caisse : un cadran-horloge à 3 verrous, jusqu'à 500 jetons et une pluie de jetons 3D.",
  "Distributeurs « Cours du Temps » : une bourse instable cachée dans les ATM, à quitter avant le krach temporel.",
  "Machine à sous : bouton « Ne pas appuyer » (8 événements, 5 s de folie), tour fantôme, gravité inversée et rouleau rebelle.",
  "Jetons de casino identiques partout (valeurs 10, 50, 100, 500), dans les quatre jeux et dans la scène 3D.",
  "Sons de jetons, de bille et de victoire (Kenney, licence CC0).",
  "Page 404 thématisée : « Rien ne va plus », la bille est tombée sur une case qui n'existe pas.",
  "Bip, la mascotte, vous conduit à la caissière quand vous n'avez plus de jetons.",
] as const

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
  return (
    <section aria-labelledby="guide-jury-casino" className="flex flex-col gap-2">
      <h2 id="guide-jury-casino" className="text-lg font-semibold">
        Guide du jury
      </h2>

      <Section titre="Où se trouve la fonctionnalité et comment l'utiliser" ouvert>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Sur l&apos;accueil, lancez le musée 3D et entrez dans le Casino Chronos.</li>
          <li>Approchez-vous d&apos;une des quatre bornes et appuyez sur E : le jeu s&apos;ouvre dans la borne.</li>
          <li>
            Les jetons sont fictifs et partagés entre les quatre jeux (1 000 au départ, recharge gratuite sous 10). Aucun
            argent réel.
          </li>
          <li>Les mêmes jeux sont aussi jouables directement sur cette page, plus bas.</li>
        </ol>
      </Section>

      <Section titre="Mécanique casino, valeur pour le visiteur et IA, jeu par jeu">
        <ul className="flex flex-col gap-2">
          {JEUX.map((j) => (
            <li key={j.nom} className="rounded-md border p-3">
              <p className="font-medium">{j.nom}</p>
              <p>
                <span className="text-muted-foreground">Mécanique : </span>
                {j.mecanique}
              </p>
              <p>
                <span className="text-muted-foreground">Ce que le visiteur y gagne : </span>
                {j.valeur}
              </p>
              <p>
                <span className="text-muted-foreground">IA : </span>
                {j.ia}
              </p>
            </li>
          ))}
        </ul>
        <p>
          <span className="font-medium">En plus, un modèle de langage : </span>
          Bip, le copilote du musée (qwen3:32b via Ollama, appelé uniquement côté serveur), répond aux questions sur les
          bornes : il explique les règles et les vraies probabilités, rappelle que la banque garde l&apos;avantage et refuse
          de donner une « méthode pour gagner ». Touche T dans le jeu, ou Alt+A sur le site.
        </p>
        <p>
          Dans les 4 jeux, le <strong>Débrief de Bip (IA)</strong> fait expliquer par le modèle de langage les chiffres
          calculés par l&apos;algorithme du jeu. Seuls des nombres et des signaux d&apos;une liste fermée partent au serveur,
          qui vérifie que chaque nombre cité par l&apos;IA est exact ; sinon, ou sans IA, il affiche le débrief local.
        </p>
        <p className="text-muted-foreground">
          Les IA des jeux sont des algorithmes locaux (statistiques, simulation, adaptation) : elles fonctionnent hors
          ligne, ne trichent jamais et ne prétendent pas prédire le hasard.
        </p>
      </Section>

      <Section titre={`Références casino supplémentaires (${REFERENCES.length})`}>
        <ul className="list-disc space-y-1 pl-5">
          {REFERENCES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </Section>

      <Section titre="Lancer le projet">
        <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
          <code>{"npm install\nnpm run dev   # puis http://localhost:3000"}</code>
        </pre>
      </Section>
    </section>
  )
}
