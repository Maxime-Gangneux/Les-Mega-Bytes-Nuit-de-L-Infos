import { Fragment } from "react"

import { cn } from "@/lib/utils"

/** Mise en forme minimale des réponses : **gras**, `code`, listes « - » ou « 1. », paragraphes. Rien d'exécutable. */
function inline(texte: string) {
  return texte.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>
    if (p.startsWith("`") && p.endsWith("`") && p.length > 2)
      return (
        <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">
          {p.slice(1, -1)}
        </code>
      )
    return <Fragment key={i}>{p}</Fragment>
  })
}

type Bloc = { type: "p"; lignes: string[] } | { type: "ul" | "ol"; items: string[] }

function blocs(texte: string): Bloc[] {
  const out: Bloc[] = []
  for (const ligne of texte.replace(/\r/g, "").split("\n")) {
    const l = ligne.trim()
    if (!l) {
      out.push({ type: "p", lignes: [] }) // séparateur de paragraphe
      continue
    }
    const puce = /^[-*•]\s+(.*)$/.exec(l)
    const num = /^\d+[.)]\s+(.*)$/.exec(l)
    const dernier = out.at(-1)
    if (puce || num) {
      const type = puce ? "ul" : "ol"
      const item = (puce ?? num)![1]
      if (dernier && dernier.type === type) dernier.items.push(item)
      else out.push({ type, items: [item] })
    } else if (dernier && dernier.type === "p" && dernier.lignes.length) dernier.lignes.push(l)
    else if (dernier && dernier.type === "p") dernier.lignes.push(l)
    else out.push({ type: "p", lignes: [l] })
  }
  return out.filter((b) => (b.type === "p" ? b.lignes.length : b.items.length))
}

export function TexteMarkdown({
  texte,
  enCours = false,
  className,
}: {
  texte: string
  enCours?: boolean
  className?: string
}) {
  const liste = blocs(texte)
  return (
    <div className={cn("flex flex-col gap-2 text-sm leading-relaxed", className)}>
      {liste.map((b, i) => {
        const dernier = i === liste.length - 1
        const curseur = enCours && dernier ? <Curseur /> : null
        if (b.type === "p")
          return (
            <p key={i}>
              {b.lignes.map((l, k) => (
                <Fragment key={k}>
                  {k > 0 && <br />}
                  {inline(l)}
                </Fragment>
              ))}
              {curseur}
            </p>
          )
        const Tag = b.type
        return (
          <Tag key={i} className={cn("flex flex-col gap-1 pl-5", b.type === "ul" ? "list-disc" : "list-decimal")}>
            {b.items.map((it, k) => (
              <li key={k}>
                {inline(it)}
                {curseur && k === b.items.length - 1 ? curseur : null}
              </li>
            ))}
          </Tag>
        )
      })}
      {enCours && liste.length === 0 && <p>{<Curseur />}</p>}
    </div>
  )
}

/** Curseur clignotant pendant que le texte arrive. */
function Curseur() {
  return (
    <span
      aria-hidden
      className="ml-0.5 inline-block h-[1.05em] w-[3px] translate-y-[0.15em] rounded-sm bg-violet-500 motion-safe:animate-pulse"
    />
  )
}
