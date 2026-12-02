/**
 * Layout racine. ⚠️ FICHIER COMMUN — prévenir l'équipe avant toute modification.
 */
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import { DefisPanel } from "@/components/defis/defis-panel"
import { DefisWidgets } from "@/components/defis/defis-widgets"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { getDefisInfo } from "@/defis/registry"
import { DefisProvider } from "@/lib/defis/store"

import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Les Mega Bytes — Nuit de l'Info",
  description: "Projet de l'équipe Les Mega Bytes pour la Nuit de l'Info",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased">
        <DefisProvider defis={getDefisInfo()}>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <DefisWidgets />
          <DefisPanel />
        </DefisProvider>
      </body>
    </html>
  )
}
