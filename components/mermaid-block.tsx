"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Copy,
  Download,
  Check,
  Maximize2,
  Minimize2,
} from "lucide-react"

interface MermaidBlockProps {
  code: string
  id: string
}

export function MermaidBlock({ code, id }: MermaidBlockProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgContainerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [copied, setCopied] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef({ x: 0, y: 0, posX: 0, posY: 0 })

  useEffect(() => {
    let cancelled = false

    const renderMermaid = async () => {
      try {
        const mermaid = (await import("mermaid")).default
        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          themeVariables: {
            primaryColor: "#22c55e",
            primaryTextColor: "#f0f0f0",
            primaryBorderColor: "#3a3a4a",
            lineColor: "#6b7280",
            secondaryColor: "#1e293b",
            tertiaryColor: "#172032",
            background: "#1a1a2e",
            mainBkg: "#1e293b",
            nodeBorder: "#3a3a4a",
            clusterBkg: "#172032",
            clusterBorder: "#3a3a4a",
            titleColor: "#f0f0f0",
            edgeLabelBackground: "#1a1a2e",
            fontFamily: "Geist, sans-serif",
          },
          securityLevel: "loose",
          fontFamily: "Geist, sans-serif",
        })

        const { svg } = await mermaid.render(`mermaid-${id}`, code)

        if (!cancelled && svgContainerRef.current) {
          svgContainerRef.current.innerHTML = svg
          const svgEl = svgContainerRef.current.querySelector("svg")
          if (svgEl) {
            svgEl.style.maxWidth = "100%"
            svgEl.style.height = "auto"
            svgEl.removeAttribute("height")
            svgEl.setAttribute("width", "100%")
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Error rendering diagram"
          )
        }
      }
    }

    renderMermaid()
    return () => {
      cancelled = true
    }
  }, [code, id])

  const handleZoomIn = () => setScale((s) => Math.min(s + 0.25, 4))
  const handleZoomOut = () => setScale((s) => Math.max(s - 0.25, 0.25))
  const handleReset = () => {
    setScale(1)
    setPosition({ x: 0, y: 0 })
  }

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      const delta = e.deltaY > 0 ? -0.1 : 0.1
      setScale((s) => Math.min(Math.max(s + delta, 0.25), 4))
    }
  }, [])

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return
      setIsDragging(true)
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        posX: position.x,
        posY: position.y,
      }
    },
    [position]
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return
      const dx = e.clientX - dragStartRef.current.x
      const dy = e.clientY - dragStartRef.current.y
      setPosition({
        x: dragStartRef.current.posX + dx,
        y: dragStartRef.current.posY + dy,
      })
    },
    [isDragging]
  )

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  /**
   * Extracts the SVG element with explicit pixel dimensions for export.
   * The key fix: we read the viewBox (or bounding box) to determine
   * intrinsic dimensions, then set explicit width/height in pixels
   * on the clone so the Image element can read correct naturalWidth/Height.
   */
  const getExportSvgBlob = (): { blob: Blob; width: number; height: number } | null => {
    const svgEl = svgContainerRef.current?.querySelector("svg")
    if (!svgEl) return null

    const clone = svgEl.cloneNode(true) as SVGSVGElement
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg")

    // Determine intrinsic dimensions from viewBox or bounding box
    let width: number
    let height: number

    const viewBox = svgEl.viewBox?.baseVal
    if (viewBox && viewBox.width > 0 && viewBox.height > 0) {
      width = viewBox.width
      height = viewBox.height
    } else {
      // Fallback: use getBoundingClientRect of the displayed SVG
      const rect = svgEl.getBoundingClientRect()
      width = rect.width
      height = rect.height
    }

    // Ensure the viewBox is set on clone
    if (!clone.getAttribute("viewBox")) {
      clone.setAttribute("viewBox", `0 0 ${width} ${height}`)
    }

    // Set explicit pixel dimensions (remove percentage-based width)
    clone.setAttribute("width", String(Math.ceil(width)))
    clone.setAttribute("height", String(Math.ceil(height)))
    clone.removeAttribute("style")

    // Add background rect
    const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect")
    bg.setAttribute("width", "100%")
    bg.setAttribute("height", "100%")
    bg.setAttribute("fill", "#1a1a2e")
    clone.insertBefore(bg, clone.firstChild)

    const serialized = new XMLSerializer().serializeToString(clone)
    const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" })

    return { blob, width: Math.ceil(width), height: Math.ceil(height) }
  }

  /**
   * Convert SVG blob to canvas using a data: URI to avoid tainted canvas.
   * Object URLs from SVG blobs taint the canvas in many browsers, but
   * base64 data: URIs do not.
   */
  const svgToCanvas = (
    svgData: { blob: Blob; width: number; height: number },
    pixelRatio: number
  ): Promise<HTMLCanvasElement> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        const dataUrl = reader.result as string
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement("canvas")
          canvas.width = svgData.width * pixelRatio
          canvas.height = svgData.height * pixelRatio
          const ctx = canvas.getContext("2d")
          if (!ctx) {
            reject(new Error("No canvas context"))
            return
          }
          ctx.scale(pixelRatio, pixelRatio)
          ctx.drawImage(img, 0, 0, svgData.width, svgData.height)
          resolve(canvas)
        }
        img.onerror = () => reject(new Error("Failed to load SVG image"))
        img.src = dataUrl
      }
      reader.onerror = () => reject(new Error("Failed to read SVG blob"))
      reader.readAsDataURL(svgData.blob)
    })
  }

  const copyAsImage = async () => {
    const svgData = getExportSvgBlob()
    if (!svgData) return

    try {
      const canvas = await svgToCanvas(svgData, 3)
      canvas.toBlob(async (blob) => {
        if (blob) {
          try {
            await navigator.clipboard.write([
              new ClipboardItem({ "image/png": blob }),
            ])
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
          } catch {
            downloadAsImage()
          }
        }
      }, "image/png")
    } catch {
      downloadAsImage()
    }
  }

  const downloadAsImage = async () => {
    const svgData = getExportSvgBlob()
    if (!svgData) return

    try {
      const canvas = await svgToCanvas(svgData, 3)
      const link = document.createElement("a")
      link.download = `mermaid-diagram-${id}.png`
      link.href = canvas.toDataURL("image/png")
      link.click()
    } catch (err) {
      console.error("Failed to download image:", err)
    }
  }

  if (error) {
    return (
      <div className="my-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
        <p className="text-sm text-destructive">
          Error en el diagrama Mermaid:
        </p>
        <pre className="mt-2 overflow-x-auto text-xs text-muted-foreground">
          {error}
        </pre>
        <details className="mt-3">
          <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
            Ver codigo fuente
          </summary>
          <pre className="mt-2 overflow-x-auto rounded bg-secondary p-3 text-xs text-foreground">
            {code}
          </pre>
        </details>
      </div>
    )
  }

  return (
    <div
      className={`group my-6 overflow-hidden rounded-xl border border-border bg-card transition-all ${
        expanded ? "fixed inset-4 z-50 my-0" : ""
      }`}
    >
      {/* Toolbar */}
      <div data-pdf-hide className="flex items-center justify-between border-b border-border bg-secondary/50 px-4 py-2">
        <span className="font-mono text-xs text-muted-foreground">
          mermaid
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title="Alejar"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[3rem] text-center font-mono text-xs text-muted-foreground">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title="Acercar"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title="Restablecer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <div className="mx-1 h-4 w-px bg-border" />
          <button
            type="button"
            onClick={copyAsImage}
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title="Copiar como imagen"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {copied ? "Copiado" : "Copiar"}
            </span>
          </button>
          <button
            type="button"
            onClick={downloadAsImage}
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title="Descargar como imagen"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">PNG</span>
          </button>
          <div className="mx-1 h-4 w-px bg-border" />
          <button
            type="button"
            onClick={() => {
              setExpanded(!expanded)
              if (!expanded) {
                setScale(1)
                setPosition({ x: 0, y: 0 })
              }
            }}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title={expanded ? "Minimizar" : "Expandir"}
          >
            {expanded ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Diagram viewport */}
      <div
        ref={containerRef}
        className={`relative overflow-hidden ${
          expanded ? "h-[calc(100%-2.5rem)]" : "min-h-[200px]"
        }`}
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          ref={svgContainerRef}
          className="flex items-center justify-center p-8"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transformOrigin: "center center",
            transition: isDragging ? "none" : "transform 0.2s ease",
          }}
        />
      </div>

      {/* Expanded overlay backdrop */}
      {expanded && (
        <div
          className="fixed inset-0 -z-10 bg-background/80 backdrop-blur-sm"
          onClick={() => setExpanded(false)}
        />
      )}
    </div>
  )
}
