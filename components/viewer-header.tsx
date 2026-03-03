"use client"

import {
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowLeft,
  FileDown,
  Loader2,
} from "lucide-react"

interface ViewerHeaderProps {
  fileName: string
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onResetZoom: () => void
  onBack: () => void
  onExportPdf: () => void
  isExporting: boolean
}

export function ViewerHeader({
  fileName,
  zoom,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onBack,
  onExportPdf,
  isExporting,
}: ViewerHeaderProps) {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-card/80 px-4 py-3 backdrop-blur-xl md:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Volver</span>
        </button>
        <div className="h-5 w-px bg-border" />
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" />
          <span className="font-mono text-sm text-foreground">{fileName}</span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {/* PDF Export button */}
        <button
          type="button"
          onClick={onExportPdf}
          disabled={isExporting}
          className="mr-2 flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
          title="Descargar como PDF"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileDown className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">
            {isExporting ? "Generando..." : "PDF"}
          </span>
        </button>

        <div className="mr-2 h-5 w-px bg-border" />

        <span className="mr-2 hidden text-xs text-muted-foreground sm:inline">
          Zoom
        </span>
        <button
          type="button"
          onClick={onZoomOut}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          title="Alejar"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <span className="min-w-[3.5rem] text-center font-mono text-xs text-muted-foreground">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={onZoomIn}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          title="Acercar"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onResetZoom}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          title="Restablecer zoom"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  )
}
