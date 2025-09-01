"use client"

import type React from "react"
import { ModalProvider } from "@/app/hooks/use-modal"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ModalProvider>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <main className="min-h-screen">{children}</main>
      </div>
    </ModalProvider>
  )
}
