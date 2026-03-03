/**
 * PDF Export — reliable approach using an offscreen iframe.
 *
 * Why an iframe?
 * - html2canvas needs fully-visible, fully-laid-out DOM.
 * - position:fixed/absolute with z-index tricks causes blank/broken captures.
 * - An iframe gives us a clean rendering context that doesn't affect the main page.
 *
 * Flow:
 * 1. Pre-render every Mermaid SVG (from the LIVE DOM) to a high-res PNG data URL
 *    using the exact same FileReader→Image→Canvas pipeline that the download
 *    buttons use (proven to avoid tainted-canvas errors).
 * 2. Build a standalone HTML string with all content, diagrams as <img>, and
 *    light-theme inline styles.
 * 3. Write it into a hidden iframe, wait for images to load.
 * 4. Capture with html2canvas inside the iframe.
 * 5. Slice the resulting canvas into A4 pages and write the PDF.
 */

// ── Helper: rasterize a live Mermaid SVG to PNG data URL ─────────────────────

function rasterizeMermaidSvg(
  svgEl: SVGSVGElement,
  pixelRatio = 3
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    let w: number, h: number
    const vb = svgEl.viewBox?.baseVal
    if (vb && vb.width > 0 && vb.height > 0) {
      w = vb.width
      h = vb.height
    } else {
      const rect = svgEl.getBoundingClientRect()
      w = rect.width || 800
      h = rect.height || 600
    }
    w = Math.ceil(w)
    h = Math.ceil(h)

    const clone = svgEl.cloneNode(true) as SVGSVGElement
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg")
    clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink")
    if (!clone.getAttribute("viewBox")) {
      clone.setAttribute("viewBox", `0 0 ${w} ${h}`)
    }
    clone.setAttribute("width", String(w))
    clone.setAttribute("height", String(h))
    clone.removeAttribute("style")

    // Dark background matching the preview theme
    const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect")
    bg.setAttribute("width", "100%")
    bg.setAttribute("height", "100%")
    bg.setAttribute("fill", "#1a1a2e")
    clone.insertBefore(bg, clone.firstChild)

    const serialized = new XMLSerializer().serializeToString(clone)
    const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" })
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement("canvas")
        canvas.width = w * pixelRatio
        canvas.height = h * pixelRatio
        const ctx = canvas.getContext("2d")!
        ctx.scale(pixelRatio, pixelRatio)
        ctx.drawImage(img, 0, 0, w, h)
        resolve({ dataUrl: canvas.toDataURL("image/png", 1.0), width: w, height: h })
      }
      img.onerror = () => reject(new Error("SVG→Image load failed"))
      img.src = dataUrl
    }
    reader.onerror = () => reject(new Error("FileReader failed"))
    reader.readAsDataURL(blob)
  })
}

// ── Main export function ─────────────────────────────────────────────────────

export async function exportToPdf(
  contentEl: HTMLElement,
  fileName: string
): Promise<void> {
  const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ])

  // ── 1. Find & pre-render Mermaid SVGs from the LIVE DOM ──
  const mermaidMap = new Map<string, { dataUrl: string; w: number; h: number }>()

  const liveSvgs = contentEl.querySelectorAll("svg")
  for (const svg of Array.from(liveSvgs)) {
    const id = svg.getAttribute("id") || ""
    if (!id.startsWith("mermaid-")) continue
    try {
      const r = await rasterizeMermaidSvg(svg, 3)
      mermaidMap.set(id, { dataUrl: r.dataUrl, w: r.width, h: r.height })
    } catch (e) {
      console.warn("[v0] PDF: skipping SVG", id, e)
    }
  }

  // ── 2. Clone content and transform it ──
  const clone = contentEl.cloneNode(true) as HTMLElement

  // Remove interactive toolbars
  clone.querySelectorAll("[data-pdf-hide]").forEach((el) => el.remove())

  // Replace each Mermaid SVG with a pre-rendered <img>
  for (const [svgId, png] of mermaidMap) {
    const svg = clone.querySelector(`#${CSS.escape(svgId)}`)
    if (!svg) continue

    const img = document.createElement("img")
    img.src = png.dataUrl
    img.setAttribute("width", String(png.w))
    img.setAttribute("height", String(png.h))
    img.style.cssText =
      "max-width:100%;height:auto;display:block;margin:12px auto;border-radius:8px;"

    // The SVG lives inside a flex wrapper with transform — climb up and replace
    // the entire viewport div contents
    let wrapper = svg.parentElement
    if (wrapper) {
      // Reset transform/overflow on the flex wrapper
      wrapper.innerHTML = ""
      wrapper.appendChild(img)
      ;(wrapper as HTMLElement).style.cssText =
        "display:flex;justify-content:center;padding:12px;transform:none;overflow:visible;"
    }
  }

  // ── 3. Build an iframe with the cleaned-up HTML ──
  const CONTENT_WIDTH = 816 // px — roughly A4 at 96dpi

  // Inline all computed styles as simple CSS overrides for light theme
  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${CONTENT_WIDTH}px;
    max-width: ${CONTENT_WIDTH}px;
    padding: 48px;
    margin: 0;
    background: #ffffff;
    color: #1a1a1a;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 16px;
    line-height: 1.6;
  }
  h1, h2, h3, h4, h5, h6 { color: #111827; }
  h1 { font-size: 2.25rem; font-weight: 700; margin: 2rem 0 1rem; padding-bottom: 0.75rem; border-bottom: 1px solid #e5e7eb; }
  h2 { font-size: 1.5rem; font-weight: 600; margin: 1.5rem 0 0.75rem; padding-bottom: 0.5rem; border-bottom: 1px solid #f3f4f6; }
  h3 { font-size: 1.25rem; font-weight: 600; margin: 1.25rem 0 0.5rem; }
  p { margin-bottom: 1rem; color: #374151; }
  a { color: #2563eb; }
  ul, ol { margin: 0 0 1rem 1.5rem; color: #374151; }
  li { margin-bottom: 0.25rem; }
  blockquote { border-left: 4px solid #3b82f6; background: #f9fafb; padding: 0.75rem 1rem; margin: 1rem 0; color: #4b5563; font-style: italic; border-radius: 0 8px 8px 0; }
  pre { background: #f3f4f6 !important; color: #1f2937 !important; padding: 1rem; border-radius: 8px; overflow-x: auto; margin: 1rem 0; font-size: 0.875rem; }
  code { font-family: ui-monospace, "Cascadia Code", Menlo, monospace; font-size: 0.875em; }
  :not(pre) > code { background: #f3f4f6; padding: 0.125rem 0.375rem; border-radius: 4px; color: #1f2937; }
  table { width: 100%; border-collapse: collapse; margin: 1rem 0; font-size: 0.875rem; }
  th { background: #f3f4f6; color: #111827; font-weight: 600; padding: 0.75rem 1rem; text-align: left; border: 1px solid #e5e7eb; }
  td { padding: 0.75rem 1rem; border: 1px solid #e5e7eb; color: #374151; }
  hr { border: none; border-top: 1px solid #e5e7eb; margin: 2rem 0; }
  img { max-width: 100%; height: auto; display: block; margin: 12px auto; }
  /* Mermaid block wrappers */
  [class*="rounded-xl"] { border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; margin: 1.5rem 0; }
</style>
</head>
<body>${clone.innerHTML}</body>
</html>`

  const iframe = document.createElement("iframe")
  iframe.style.cssText = `
    position: fixed;
    top: 0; left: 0;
    width: ${CONTENT_WIDTH}px;
    height: 100vh;
    opacity: 0;
    pointer-events: none;
    z-index: -9999;
    border: none;
  `
  document.body.appendChild(iframe)

  // Write content into iframe
  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document
  if (!iframeDoc) {
    document.body.removeChild(iframe)
    throw new Error("Could not access iframe document")
  }
  iframeDoc.open()
  iframeDoc.write(htmlContent)
  iframeDoc.close()

  // Wait for all images inside iframe to load
  await new Promise<void>((resolve) => {
    const check = () => {
      const imgs = iframeDoc.querySelectorAll("img")
      const allLoaded = Array.from(imgs).every((img) => img.complete && img.naturalWidth > 0)
      if (allLoaded) {
        resolve()
      } else {
        setTimeout(check, 100)
      }
    }
    // Give initial time for images to start loading
    setTimeout(check, 200)
  })

  // Extra settle time
  await new Promise((r) => setTimeout(r, 300))

  // Resize iframe to full content height
  const bodyHeight = iframeDoc.body.scrollHeight
  iframe.style.height = bodyHeight + "px"
  await new Promise((r) => setTimeout(r, 100))

  // ── 4. Capture with html2canvas INSIDE the iframe ──
  let canvas: HTMLCanvasElement
  try {
    canvas = await html2canvas(iframeDoc.body, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      logging: false,
      width: CONTENT_WIDTH,
      windowWidth: CONTENT_WIDTH,
      height: bodyHeight,
    })
  } finally {
    document.body.removeChild(iframe)
  }

  // ── 5. Slice into A4 pages ──
  const A4_W_MM = 210
  const A4_H_MM = 297
  const MARGIN_MM = 10
  const printW = A4_W_MM - MARGIN_MM * 2
  const printH = A4_H_MM - MARGIN_MM * 2
  const DPR = 2

  const cssPxW = canvas.width / DPR
  const cssPxH = canvas.height / DPR
  const pxToMm = printW / cssPxW
  const pageH_cssPx = printH / pxToMm
  const totalPages = Math.ceil(cssPxH / pageH_cssPx)

  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })

  for (let p = 0; p < totalPages; p++) {
    if (p > 0) pdf.addPage()

    const srcY = Math.round(p * pageH_cssPx * DPR)
    const srcH = Math.min(Math.round(pageH_cssPx * DPR), canvas.height - srcY)
    if (srcH <= 0) break

    const pageCanvas = document.createElement("canvas")
    pageCanvas.width = canvas.width
    pageCanvas.height = srcH
    const ctx = pageCanvas.getContext("2d")!
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height)
    ctx.drawImage(canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH)

    const dataUrl = pageCanvas.toDataURL("image/png", 1.0)
    const sliceHMm = (srcH / DPR) * pxToMm
    pdf.addImage(dataUrl, "PNG", MARGIN_MM, MARGIN_MM, printW, sliceHMm, undefined, "FAST")
  }

  pdf.save(fileName.replace(/\.(md|markdown)$/i, "") + ".pdf")
}
