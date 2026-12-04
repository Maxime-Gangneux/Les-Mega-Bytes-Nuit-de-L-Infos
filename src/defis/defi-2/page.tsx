import { ChoixJeu } from "./components/choix-jeu";
import { textes } from "./textes";

export default function PageLaserGame() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-3 p-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">{textes.titre}</h1>
        <p className="text-sm text-muted-foreground">{textes.accroche}</p>
      </header>
      <ChoixJeu />
    </main>
  );
}
