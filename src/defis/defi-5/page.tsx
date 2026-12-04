/**
 * Page /defis/defi-5 : présentation du livrable GreenSkill (deux skills Claude d'éco-conception),
 * téléchargement des paquets compilés et résultats sur le code du projet national.
 * Server Component : aucune ligne de JavaScript envoyée au navigateur (cohérent avec le sujet).
 */
import { Download, FileText, Leaf } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

import { DECLENCHEURS, DEPOT, ETAPES, MESURES, OSS, QUALIFICATION, SCAN, SKILLS } from "./donnees"

const RAPPORT = `${DEPOT}/blob/develop/src/defis/defi-5/RAPPORT-PROJET-NATIONAL.md`
const SOURCES = `${DEPOT}/tree/develop/.claude/skills`
const RAPPORT_OSS = `${DEPOT}/blob/develop/.claude/skills/greenskill-analyser/evaluations/eshoponweb/RAPPORT.md`

export default function Page() {
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-10">
      <header className="flex flex-col gap-3">
        <Badge variant="secondary" className="w-fit">
          <Leaf aria-hidden /> Défi GreenSkill · éco-conception
        </Badge>
        <h1 className="font-heading text-3xl font-bold">GreenSkill : apprendre à Claude à écrire du code sobre</h1>
        <p className="max-w-prose text-muted-foreground">
          Deux skills Claude qui détectent et corrigent les structures de code qui surconsomment (mémoire, CPU,
          entrées/sorties, réseau…), puis mesurent le gain et le comparent au coût de l&apos;analyse en tokens. Nous les
          avons appliqués au code de ce site.
        </p>
      </header>

      <section aria-labelledby="skills-titre" className="flex flex-col gap-4">
        <h2 id="skills-titre" className="font-heading text-2xl font-bold">
          Les deux skills
        </h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {SKILLS.map((s) => (
            <li key={s.nom}>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="font-mono">{s.commande}</CardTitle>
                  <CardDescription>{s.role}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1 text-sm text-muted-foreground">{s.contenu}</CardContent>
                <CardFooter>
                  <Button asChild variant="outline">
                    <a href={s.fichier} download>
                      <Download aria-hidden /> Télécharger {s.nom}.skill ({s.taille})
                    </a>
                  </Button>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
        <div className="grid gap-4 text-sm md:grid-cols-2">
          <div className="rounded-lg border p-4">
            <p className="mb-2 font-medium">Installer</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>
                Claude Code : les skills sont dans <code className="rounded bg-muted px-1">.claude/skills/</code> du
                dépôt, chargés automatiquement en ouvrant le projet.
              </li>
              <li>Ailleurs : importer les deux fichiers .skill dans les réglages de Claude (section Skills).</li>
              <li>
                Recompiler les paquets :{" "}
                <code className="rounded bg-muted px-1">python3 src/defis/defi-5/outils/compiler-skills.py</code>{" "}
                (vérifie l&apos;en-tête et lance l&apos;autotest du scanner avant d&apos;écrire les archives).
              </li>
            </ul>
          </div>
          <div className="rounded-lg border p-4">
            <p className="mb-2 font-medium">Claude les active quand on lui dit…</p>
            <ul className="list-disc space-y-1 pl-5 font-mono text-xs text-muted-foreground">
              {DECLENCHEURS.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="methode-titre" className="flex flex-col gap-4">
        <h2 id="methode-titre" className="font-heading text-2xl font-bold">
          La méthode, en 7 étapes
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ETAPES.map((e, i) => (
            <li key={e.titre} className="rounded-lg border p-3 text-sm">
              <p className="font-medium">
                {i + 1}. {e.titre}
              </p>
              <p className="text-muted-foreground">{e.texte}</p>
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted-foreground">
          Le skill est lui-même sobre : il scanne d&apos;abord, lit ensuite, ne charge qu&apos;une fiche de règles par
          langage et s&apos;arrête quand les gains restants sont marginaux.
        </p>
      </section>

      <section aria-labelledby="resultats-titre" className="flex flex-col gap-4">
        <h2 id="resultats-titre" className="font-heading text-2xl font-bold">
          Appliqué à notre propre code
        </h2>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {SCAN.map((s) => (
            <div key={s.libelle} className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">{s.libelle}</dt>
              <dd className="font-mono text-2xl font-bold">{s.valeur}</dd>
            </div>
          ))}
        </dl>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left font-medium">Ce que l&apos;IA a fait de chaque constat</caption>
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="py-2 pr-3 font-medium">Constat</th>
                <th scope="col" className="py-2 pr-3 font-medium">Verdict</th>
                <th scope="col" className="py-2 font-medium">Pourquoi</th>
              </tr>
            </thead>
            <tbody>
              {QUALIFICATION.map((q) => (
                <tr key={q.constat} className="border-b align-top">
                  <td className="py-2 pr-3">{q.constat}</td>
                  <td className="py-2 pr-3">
                    <Badge variant={q.verdict === "Corrigé" ? "default" : "secondary"}>{q.verdict}</Badge>
                  </td>
                  <td className="py-2 text-muted-foreground">{q.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left font-medium">
              Correctif mesuré : le Croupier IA calcule une fois le résultat des 38 cases au lieu de 250 000 fois
            </caption>
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="py-2 pr-3 font-medium">Mesure</th>
                <th scope="col" className="py-2 pr-3 font-medium">Avant</th>
                <th scope="col" className="py-2 pr-3 font-medium">Après</th>
                <th scope="col" className="py-2 font-medium">Gain</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {MESURES.map((m) => (
                <tr key={m.mesure} className="border-b">
                  <td className="py-2 pr-3 font-sans">{m.mesure}</td>
                  <td className="py-2 pr-3">{m.avant}</td>
                  <td className="py-2 pr-3">{m.apres}</td>
                  <td className="py-2 font-bold">{m.gain}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Coût en tokens contre gain : le bilan honnête</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p>
              L&apos;intervention a coûté environ 0,31 $ et 7 Wh (fourchette 2 à 24 Wh). À 500 analyses du croupier par
              jour, l&apos;énergie économisée ne la rembourse qu&apos;après environ 1 an et demi.
            </p>
            <p className="text-muted-foreground">
              Le vrai gain est ailleurs : le calcul passe de 11,5 ms à 1,6 ms sur le fil principal, alors qu&apos;une image
              du musée 3D n&apos;a que 16 ms pour être dessinée. Les autres constats ne valaient pas une correction, et le
              skill le dit au lieu de réécrire du code déjà sobre.
            </p>
          </CardContent>
          <CardFooter className="flex flex-wrap gap-2">
            <Button asChild>
              <a href={RAPPORT}>
                <FileText aria-hidden /> Lire le rapport complet
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={SOURCES}>Code source des skills</a>
            </Button>
          </CardFooter>
        </Card>
            </section>
      <section aria-labelledby="oss-titre" className="flex flex-col gap-4">
        <h2 id="oss-titre" className="font-heading text-2xl font-bold">
          Testé sur un projet open source : {OSS.nom}
        </h2>
        <p className="text-muted-foreground">
          <a href={OSS.projet} className="underline underline-offset-4">
            {OSS.nom}
          </a>
          , {OSS.description} Les faux positifs rencontrés ont servi à affiner les règles du scanner.
        </p>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {OSS.scan.map((s) => (
            <div key={s.libelle} className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">{s.libelle}</dt>
              <dd className="font-mono text-2xl font-bold">{s.valeur}</dd>
            </div>
          ))}
        </dl>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left font-medium">
              Correctifs mesurés : HttpClient partagé (IHttpClientFactory) et dictionnaires au lieu de recherches linéaires
            </caption>
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="py-2 pr-3 font-medium">Mesure</th>
                <th scope="col" className="py-2 pr-3 font-medium">Avant</th>
                <th scope="col" className="py-2 pr-3 font-medium">Après</th>
                <th scope="col" className="py-2 font-medium">Gain</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {OSS.mesures.map((m) => (
                <tr key={m.mesure} className="border-b">
                  <td className="py-2 pr-3 font-sans">{m.mesure}</td>
                  <td className="py-2 pr-3">{m.avant}</td>
                  <td className="py-2 pr-3">{m.apres}</td>
                  <td className="py-2 font-bold">{m.gain}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground">
          Bilan : environ 1,27 $ de tokens. Le gain énergétique est faible pour une seule instance, mais il se rembourse en
          un mois environ sur une flotte de 50 serveurs, et le pré-filtre est rentable dès la première analyse.
        </p>
        <div>
          <Button asChild variant="outline">
            <a href={RAPPORT_OSS}>
              <FileText aria-hidden /> Rapport eShopOnWeb (patch et benchmark reproductibles)
            </a>
          </Button>
        </div>
      </section>
    </section>
  )
}
