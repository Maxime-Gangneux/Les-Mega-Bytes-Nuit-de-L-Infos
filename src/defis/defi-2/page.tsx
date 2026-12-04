import JeuLaserGame from "./components/jeu-laser-game";

export default function PageLaserGame() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Laser Game</h1>
        <p className="text-sm text-muted-foreground">
          Explore le labyrinthe et trouve la sortie.
        </p>
      </header>
      <JeuLaserGame />
    </main>
  );
}
