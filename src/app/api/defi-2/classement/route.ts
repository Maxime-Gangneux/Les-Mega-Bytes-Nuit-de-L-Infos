/**
 * Classement serveur du Laser Game, conservé dans data/defi-2/classement.json.
 * Si le disque est en lecture seule (serverless), il reste en mémoire.
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse, type NextRequest } from "next/server";

import { classer, CRITERES, validerScore, type Critere, type Score } from "@/defis/defi-2/moteur/classement-commun";

export const dynamic = "force-dynamic";

const scores = new Map<string, Score>();
const MAXIMUM = 500;
const envois = new Map<string, number[]>();
const FENETRE = 60_000;
const ENVOIS_PAR_FENETRE = 10;

const FICHIER = path.join(process.cwd(), "data", "defi-2", "classement.json");
let chargement: Promise<void> | null = null;
let ecriture: Promise<void> = Promise.resolve();

/** Relit le fichier une seule fois, au premier appel. */
function charger(): Promise<void> {
  chargement ??= readFile(FICHIER, "utf8")
    .then((texte) => {
      const brut: unknown = JSON.parse(texte);
      if (!Array.isArray(brut)) return;
      for (const s of brut.map(validerScore)) if (s) scores.set(s.id, s);
    })
    .catch(() => {});
  return chargement;
}

/** Écritures à la suite ; fichier temporaire puis renommage pour ne jamais le tronquer. */
function sauvegarder(): Promise<void> {
  ecriture = ecriture.then(async () => {
    try {
      await mkdir(path.dirname(FICHIER), { recursive: true });
      await writeFile(`${FICHIER}.tmp`, JSON.stringify([...scores.values()]));
      await rename(`${FICHIER}.tmp`, FICHIER);
    } catch (erreur) {
      console.warn("Classement non enregistré sur le disque", erreur);
    }
  });
  return ecriture;
}

export async function GET(requete: NextRequest) {
  await charger();
  const demande = requete.nextUrl.searchParams.get("critere") as Critere;
  const critere = CRITERES.includes(demande) ? demande : "score";
  return NextResponse.json(classer([...scores.values()], critere));
}

function tropDEnvois(ip: string): boolean {
  const maintenant = Date.now();
  if (envois.size > 1000) envois.clear();
  const recents = (envois.get(ip) ?? []).filter((t) => maintenant - t < FENETRE);
  recents.push(maintenant);
  envois.set(ip, recents);
  return recents.length > ENVOIS_PAR_FENETRE;
}

export async function POST(requete: NextRequest) {
  const ip = requete.headers.get("x-forwarded-for")?.split(",")[0] ?? "inconnu";
  if (tropDEnvois(ip)) return NextResponse.json({ erreur: "Trop d'envois" }, { status: 429 });

  const texte = await requete.text();
  if (texte.length > 1000) return NextResponse.json({ erreur: "Requête trop grande" }, { status: 413 });
  let corps: unknown;
  try {
    corps = JSON.parse(texte);
  } catch {
    return NextResponse.json({ erreur: "JSON invalide" }, { status: 400 });
  }
  const score = validerScore(corps);
  if (!score) return NextResponse.json({ erreur: "Score refusé" }, { status: 400 });
  await charger();
  if (scores.has(score.id)) return NextResponse.json({ erreur: "Déjà enregistré" }, { status: 409 });

  scores.set(score.id, { ...score, date: Date.now() });
  if (scores.size > MAXIMUM) {
    // On garde les meilleurs scores.
    const plusFaible = [...scores.values()].sort((a, b) => a.score - b.score)[0];
    scores.delete(plusFaible.id);
  }
  await sauvegarder();
  return NextResponse.json({ ok: true }, { status: 201 });
}
