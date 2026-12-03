"use client"

import { AnimatePresence, motion } from "motion/react"
import { Crosshair, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { MnemoMessage } from "../engine/triggers"
import { BorderBeam } from "./magicui/border-beam"

type Props = { message: MnemoMessage | null; clippy: boolean; onClose: () => void; onMontrer: () => void }

export function Bubble({ message, clippy, onClose, onMontrer }: Props) {
  return (
    // La zone live reste montée en permanence pour que les lecteurs d'écran annoncent chaque message.
    <div role="status" aria-live="polite" aria-atomic="true">
      <AnimatePresence mode="wait">
        {message && (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 10, scale: 0.94, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.96, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className={cn(
              "relative w-72 origin-bottom-right overflow-hidden rounded-2xl rounded-br-sm border bg-popover p-3.5 text-sm text-popover-foreground shadow-xl",
              message.kind === "error" && "border-destructive/40",
              clippy && "border-amber-400/60",
            )}
          >
            {clippy && <BorderBeam size={60} duration={3} colorFrom="#f59e0b" colorTo="#ef4444" />}
            <div className="flex items-start gap-2">
              <div className="flex flex-1 flex-col gap-2.5">
                <p className="text-xs font-medium text-sky-600 dark:text-sky-300">
                  Mnémo{clippy && <span className="ml-1 text-amber-600 dark:text-amber-300">· mode Clippy</span>}
                </p>
                <p className="leading-snug">{message.text}</p>
                {(message.cible || message.bouton) && (
                  <div className="flex flex-wrap gap-1.5">
                    {message.cible && (
                      <Button size="sm" variant="secondary" onClick={onMontrer}>
                        <Crosshair /> {message.libelleCible ?? "Me montrer"}
                      </Button>
                    )}
                    {message.bouton && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          message.bouton?.run()
                          onClose()
                        }}
                      >
                        {message.bouton.libelle}
                      </Button>
                    )}
                  </div>
                )}
              </div>
              <Button variant="ghost" size="icon-xs" className="-mt-1 -mr-1 shrink-0" onClick={onClose} aria-label="Fermer la bulle (Échap)">
                <X />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
