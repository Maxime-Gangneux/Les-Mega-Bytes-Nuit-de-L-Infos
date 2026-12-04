"use client"

import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

/**
 * Texte « qui travaille » : un reflet traverse les lettres (façon Magic UI « animated shiny text »).
 * Version locale en motion : pas besoin de keyframes dans globals.css (fichier commun).
 */
export function TexteShimmer({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  if (reduce) return <span className={cn("text-muted-foreground", className)}>{children}</span>
  return (
    <motion.span
      className={cn(
        "bg-[linear-gradient(110deg,var(--color-muted-foreground)_35%,var(--color-foreground)_50%,var(--color-muted-foreground)_65%)] bg-[length:250%_100%] bg-clip-text text-transparent",
        className,
      )}
      animate={{ backgroundPosition: ["100% 0%", "-100% 0%"] }}
      transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
    >
      {children}
    </motion.span>
  )
}
