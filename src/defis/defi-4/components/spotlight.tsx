"use client"

/**
 * Mise en lumière d'un élément : les points de Mnémo s'envolent jusqu'à lui, puis un halo l'entoure.
 * Avec prefers-reduced-motion : halo fixe, sans trajet.
 */
import { motion, useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"

const DOTS = 12

export function Spotlight({
  target,
  from,
  duree = 4500,
  onDone,
}: {
  target: HTMLElement
  from: DOMRect | null
  duree?: number
  onDone: () => void
}) {
  const reduce = useReducedMotion()
  const [rect, setRect] = useState<DOMRect | null>(null)

  useEffect(() => {
    const measure = () => setRect(target.getBoundingClientRect())
    const t0 = setTimeout(measure, reduce ? 0 : 450) // laisse finir le défilement
    const t1 = setTimeout(onDone, duree)
    window.addEventListener("scroll", measure, true)
    window.addEventListener("resize", measure)
    return () => {
      clearTimeout(t0)
      clearTimeout(t1)
      window.removeEventListener("scroll", measure, true)
      window.removeEventListener("resize", measure)
    }
  }, [target, reduce, onDone, duree])

  if (!rect) return null
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed z-[60] rounded-xl border-2 border-sky-400 shadow-[0_0_0_6px_rgba(56,189,248,0.18),0_0_40px_rgba(139,92,246,0.35)]"
        style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }}
        initial={{ opacity: 0, scale: 1.08 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: reduce ? 0 : 0.55, type: "spring", stiffness: 300, damping: 22 }}
      />
      {!reduce &&
        from &&
        Array.from({ length: DOTS }, (_, i) => {
          const ang = (i / DOTS) * Math.PI * 2
          return (
            <motion.span
              key={i}
              aria-hidden
              className="pointer-events-none fixed top-0 left-0 z-[60] size-2 rounded-full"
              style={{ background: `hsl(${195 + (i / DOTS) * 75} 90% 60%)` }}
              initial={{ x: from.left + from.width / 2, y: from.top + from.height / 2, opacity: 1, scale: 1 }}
              animate={{
                x: [from.left + from.width / 2, cx + Math.cos(ang) * (rect.width / 2 + 10)],
                y: [from.top + from.height / 2, cy + Math.sin(ang) * (rect.height / 2 + 10)],
                opacity: [1, 1, 0],
                scale: [1, 1.5, 0.3],
              }}
              transition={{ duration: 0.8, delay: i * 0.035, ease: "easeInOut" }}
            />
          )
        })}
    </>
  )
}
