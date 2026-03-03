"use client"

import { useState, useCallback, useRef } from "react"
import { UploadZone } from "@/components/upload-zone"
import { MarkdownRenderer } from "@/components/markdown-renderer"
import { ViewerHeader } from "@/components/viewer-header"
import { AppHeader } from "@/components/app-header"
import { exportToPdf } from "@/lib/pdf-export"

export default function Home() {
  const [markdown, setMarkdown] = useState<string | null>(null)
  const [fileName, setFileName] = useState("")
  const [docZoom, setDocZoom] = useState(1)
  const [isExporting, setIsExporting] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  const handleFileLoaded = useCallback((content: string, name: string) => {
    setMarkdown(content)
    setFileName(name)
    setDocZoom(1)
  }, [])

  const handleBack = useCallback(() => {
    setMarkdown(null)
    setFileName("")
    setDocZoom(1)
  }, [])

  const handleDocZoomIn = () => setDocZoom((z) => Math.min(z + 0.1, 2))
  const handleDocZoomOut = () => setDocZoom((z) => Math.max(z - 0.1, 0.5))
  const handleDocZoomReset = () => setDocZoom(1)

  const handleExportPdf = useCallback(async () => {
    if (!contentRef.current || isExporting) return
    setIsExporting(true)
    try {
      await exportToPdf(contentRef.current, fileName)
    } catch (err) {
      console.error("PDF export failed:", err)
    } finally {
      setIsExporting(false)
    }
  }, [fileName, isExporting])

  if (!markdown) {
    return (
      <main className="min-h-screen bg-background">
        <AppHeader />
        <UploadZone onFileLoaded={handleFileLoaded} />
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <ViewerHeader
        fileName={fileName}
        zoom={docZoom}
        onZoomIn={handleDocZoomIn}
        onZoomOut={handleDocZoomOut}
        onResetZoom={handleDocZoomReset}
        onBack={handleBack}
        onExportPdf={handleExportPdf}
        isExporting={isExporting}
      />
      <div
        ref={contentRef}
        className="mx-auto px-4 py-8 md:px-8 lg:px-12"
        style={{
          transform: `scale(${docZoom})`,
          transformOrigin: "top center",
          transition: "transform 0.2s ease",
        }}
      >
        <MarkdownRenderer content={markdown} />
      </div>
    </main>
  )
}
