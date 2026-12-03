"use client"

import { Button } from "@/components/ui/button"
import { emitDots } from "@/lib/dots/bus"

/** Ouvre la discussion avec Mnémo depuis n'importe où, éventuellement avec une question envoyée directement. */
export function BoutonOuvrirCopilote({
  requete,
  envoyer = false,
  children,
  ...props
}: { requete?: string; envoyer?: boolean } & Omit<React.ComponentProps<typeof Button>, "onClick">) {
  return (
    <Button {...props} onClick={() => emitDots("dots:ouvrir", { defi: "defi-3", prefill: requete, envoyer })}>
      {children}
    </Button>
  )
}
