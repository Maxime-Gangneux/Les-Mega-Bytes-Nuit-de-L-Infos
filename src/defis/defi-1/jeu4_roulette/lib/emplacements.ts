import { NB_CASES, NUMERO_00, couleurDe, libelleNumero } from "../data/roue"
import { NUMERATEUR_COTE } from "../data/reglages"

export type TypeMise =
  | "plein"
  | "cheval"
  | "transversale"
  | "carre"
  | "sixain"
  | "douzaine"
  | "colonne"
  | "chance-simple"

/** Un endroit du tapis où l'on peut poser des jetons. */
export type Emplacement = {
  id: string
  type: TypeMise
  libelle: string
  /** Numéros couverts (0 à 36, et 37 pour le « 00 »). */
  numeros: readonly number[]
  /** Cote : gain total, mise comprise. */
  cote: number
}

const fabrique = (id: string, type: TypeMise, libelle: string, numeros: number[]): Emplacement => ({
  id,
  type,
  libelle,
  numeros,
  cote: NUMERATEUR_COTE / numeros.length,
})

const liste = (numeros: number[]) => numeros.map(libelleNumero).join("-")
const de1a36 = Array.from({ length: 36 }, (_, i) => i + 1)

function construire(): Emplacement[] {
  const res: Emplacement[] = []

  for (let n = 0; n < NB_CASES; n++) {
    res.push(fabrique(`plein-${libelleNumero(n)}`, "plein", `Plein ${libelleNumero(n)}`, [n]))
  }

  // Chevaux : voisins horizontaux, voisins verticaux, et ceux du 0 et du 00.
  const chevaux: number[][] = []
  for (let n = 1; n <= 35; n++) if (n % 3 !== 0) chevaux.push([n, n + 1])
  for (let n = 1; n <= 33; n++) chevaux.push([n, n + 3])
  chevaux.push([0, 1], [0, 2], [NUMERO_00, 2], [NUMERO_00, 3], [0, NUMERO_00])
  for (const c of chevaux) res.push(fabrique(`cheval-${c.map(libelleNumero).join("-")}`, "cheval", `Cheval ${liste(c)}`, c))

  // Transversales : les 12 lignes, plus les trios du 0 et du 00.
  for (let n = 1; n <= 34; n += 3) res.push(fabrique(`transversale-${n}-${n + 1}-${n + 2}`, "transversale", `Transversale ${n}-${n + 2}`, [n, n + 1, n + 2]))
  for (const t of [[0, 1, 2], [NUMERO_00, 2, 3], [0, NUMERO_00, 2]]) {
    res.push(fabrique(`transversale-${t.map(libelleNumero).join("-")}`, "transversale", `Transversale ${liste(t)}`, t))
  }

  // Carrés : quatre numéros qui se touchent. La « ligne de 5 » du 0-00 n'existe pas ici.
  for (let n = 1; n <= 32; n++) {
    if (n % 3 === 0) continue
    const c = [n, n + 1, n + 3, n + 4]
    res.push(fabrique(`carre-${c.join("-")}`, "carre", `Carré ${liste(c)}`, c))
  }

  for (let n = 1; n <= 31; n += 3) {
    res.push(fabrique(`sixain-${n}-${n + 5}`, "sixain", `Sixain ${n}-${n + 5}`, [n, n + 1, n + 2, n + 3, n + 4, n + 5]))
  }

  for (let d = 0; d < 3; d++) {
    res.push(fabrique(`douzaine-${d + 1}`, "douzaine", `${d + 1}${d === 0 ? "re" : "e"} douzaine (${d * 12 + 1}-${d * 12 + 12})`, de1a36.filter((n) => Math.floor((n - 1) / 12) === d)))
  }
  for (let c = 1; c <= 3; c++) {
    res.push(fabrique(`colonne-${c}`, "colonne", `${c}${c === 1 ? "re" : "e"} colonne`, de1a36.filter((n) => (n % 3 || 3) === c)))
  }

  const estRouge = (n: number) => couleurDe(n) === "rouge"
  res.push(fabrique("rouge", "chance-simple", "Rouge", de1a36.filter(estRouge)))
  res.push(fabrique("noir", "chance-simple", "Noir", de1a36.filter((n) => !estRouge(n))))
  res.push(fabrique("pair", "chance-simple", "Pair", de1a36.filter((n) => n % 2 === 0)))
  res.push(fabrique("impair", "chance-simple", "Impair", de1a36.filter((n) => n % 2 === 1)))
  res.push(fabrique("manque", "chance-simple", "Manque (1-18)", de1a36.filter((n) => n <= 18)))
  res.push(fabrique("passe", "chance-simple", "Passe (19-36)", de1a36.filter((n) => n >= 19)))

  return res
}

export const EMPLACEMENTS: readonly Emplacement[] = construire()

export const EMPLACEMENT_PAR_ID: ReadonlyMap<string, Emplacement> = new Map(EMPLACEMENTS.map((e) => [e.id, e]))
