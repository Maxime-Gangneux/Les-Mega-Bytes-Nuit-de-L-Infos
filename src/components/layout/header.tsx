/**
 * Header global. Les liens des défis n'apparaissent que si le défi est actif.
 * ⚠️ FICHIER COMMUN.
 */
import Link from "next/link"

import { DefiGate } from "@/components/defis/defi-gate"
import { defis } from "@/defis/registry"

export function Header() {
  return (
    <header className="border-b">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
        <Link href="/" className="font-heading text-lg font-semibold">
          Les Mega Bytes
        </Link>
        <div className="ml-auto flex flex-wrap items-center gap-4 text-sm">
          {defis.map(({ id, lienNav }) =>
            lienNav ? (
              <DefiGate key={id} id={id}>
                <Link href={`/defis/${id}`} className="text-muted-foreground hover:text-foreground">
                  {lienNav}
                </Link>
              </DefiGate>
            ) : null,
          )}
        </div>
      </nav>
    </header>
  )
}
