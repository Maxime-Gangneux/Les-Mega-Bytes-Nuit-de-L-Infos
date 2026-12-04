/** Vue visiteur : derniers instantanés des parties en cours, EN MÉMOIRE. */
import { NextResponse, type NextRequest } from "next/server";

import { validerInstantane, type Instantane } from "@/defis/defi-2/moteur/direct";

export const dynamic = "force-dynamic";

const parties = new Map<string, { vue: Instantane; recu: number }>();
const EXPIRATION = 15_000;
const MAXIMUM = 50;

function nettoyer() {
  const limite = Date.now() - EXPIRATION;
  for (const [code, p] of parties) if (p.recu < limite) parties.delete(code);
}

export function GET(requete: NextRequest) {
  nettoyer();
  const code = requete.nextUrl.searchParams.get("code");
  if (code) {
    const partie = parties.get(code);
    return partie ? NextResponse.json(partie.vue) : NextResponse.json({ erreur: "Introuvable" }, { status: 404 });
  }
  return NextResponse.json(
    [...parties.values()].filter((p) => !p.vue.fini).map(({ vue }) => ({ code: vue.code, pseudo: vue.pseudo, score: vue.score, niveau: vue.niveau })),
  );
}

export async function POST(requete: NextRequest) {
  const texte = await requete.text();
  if (texte.length > 8000) return NextResponse.json({ erreur: "Trop grand" }, { status: 413 });
  let vue: Instantane | null = null;
  try {
    vue = validerInstantane(JSON.parse(texte));
  } catch {
    vue = null;
  }
  if (!vue) return NextResponse.json({ erreur: "Refusé" }, { status: 400 });
  nettoyer();
  const ancienne = parties.get(vue.code);
  if (ancienne && Date.now() - ancienne.recu < 100) return NextResponse.json({ erreur: "Trop rapide" }, { status: 429 });
  if (!ancienne && parties.size >= MAXIMUM) return NextResponse.json({ erreur: "Complet" }, { status: 503 });
  parties.set(vue.code, { vue, recu: Date.now() });
  return NextResponse.json({ ok: true });
}
