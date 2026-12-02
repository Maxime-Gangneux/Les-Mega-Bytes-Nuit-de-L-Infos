/**
 * Page d'accueil — cœur du sujet principal de la Nuit de l'Info.
 * Domaine : équipe "thème" (voir src/theme/CLAUDE.md).
 */
export default function HomePage() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-16">
      <h1 className="font-heading text-4xl font-bold">Sujet principal</h1>
      <p className="max-w-2xl text-muted-foreground">
        Le sujet de la Nuit de l&apos;Info sera développé ici. Utilisez le bouton « Défis » en bas à gauche pour
        activer ou désactiver les défis.
      </p>
    </section>
  )
}
