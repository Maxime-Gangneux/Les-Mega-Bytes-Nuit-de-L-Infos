/**
 * Injecte les Widgets de tous les défis actifs (rendu dans le layout racine).
 * ⚠️ FICHIER COMMUN.
 */
import { defis } from "@/defis/registry"

import { DefiGate } from "./defi-gate"

export function DefisWidgets() {
  return (
    <>
      {defis.map(({ id, Widget }) =>
        Widget ? (
          <DefiGate key={id} id={id}>
            <Widget />
          </DefiGate>
        ) : null,
      )}
    </>
  )
}
