"use client"

import { FileText } from "lucide-react"

export function AppHeader() {
  return (
    <header className="flex items-center justify-between border-b border-border bg-card/80 px-4 py-4 backdrop-blur-xl md:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <FileText className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h1 className="text-sm font-semibold text-foreground">MD Viewer</h1>
          <p className="text-xs text-muted-foreground">
            Markdown + Mermaid
          </p>
        </div>
      </div>
    </header>
  )
}
