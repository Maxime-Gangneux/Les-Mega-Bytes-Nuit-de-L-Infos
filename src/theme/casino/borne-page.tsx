/**
 * Page d'une borne du casino 3D : /casino/borne/<jeu>.
 * Elle est ouverte dans une iframe par la scène 3D quand le visiteur s'installe devant une machine.
 */
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { BorneJeu } from "./borne-jeu"
import { BORNES, estBorne } from "./bornes"

export function generateStaticParams() {
  return Object.keys(BORNES).map((jeu) => ({ jeu }))
}

export async function generateMetadata({ params }: { params: Promise<{ jeu: string }> }): Promise<Metadata> {
  const { jeu } = await params
  return { title: estBorne(jeu) ? `${BORNES[jeu].titre} · Casino Chronos` : "Borne introuvable" }
}

export default async function BornePage({ params }: { params: Promise<{ jeu: string }> }) {
  const { jeu } = await params
  if (!estBorne(jeu)) notFound()
  return <BorneJeu jeu={jeu} />
}
