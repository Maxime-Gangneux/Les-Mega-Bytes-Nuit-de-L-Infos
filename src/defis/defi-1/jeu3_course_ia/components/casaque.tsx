import { cn } from "@/lib/utils"

import type { Partant } from "../types"

export function Casaque({ partant, className }: { partant: Partant; className?: string }) {
  return (
    <span
      className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-white text-sm font-black text-black", className)}
      style={{ background: partant.casaque }}
    >
      {partant.numero}
    </span>
  )
}
