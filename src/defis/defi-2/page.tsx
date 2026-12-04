import { ChoixJeu } from "./components/choix-jeu";
import { GuideJury } from "./components/guide-jury";
import { textes } from "./textes";

export default function PageLaserGame() {
  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-3 p-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">{textes.titre}</h1>
        <p className="text-sm text-muted-foreground">{textes.accroche}</p>
        <a href="#guide-jury-titre" className="inline-block text-sm font-medium underline underline-offset-4">
          Aide : règles, séquences cachées et guide du jury
        </a>
      </header>
      <ChoixJeu />
      <GuideJury />
    </section>
  );
}
