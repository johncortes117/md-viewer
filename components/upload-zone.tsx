"use client"

import { useCallback, useState, useRef } from "react"
import { Upload, FileText } from "lucide-react"

interface UploadZoneProps {
  onFileLoaded: (content: string, fileName: string) => void
}

export function UploadZone({ onFileLoaded }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    (file: File) => {
      if (!file.name.endsWith(".md") && !file.name.endsWith(".markdown")) {
        return
      }
      const reader = new FileReader()
      reader.onload = (e) => {
        const text = e.target?.result as string
        onFileLoaded(text, file.name)
      }
      reader.readAsText(file)
    },
    [onFileLoaded]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleClick = () => {
    inputRef.current?.click()
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <button
        type="button"
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group relative flex w-full max-w-xl cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-8 py-16 transition-all duration-300 ${
          isDragging
            ? "border-primary bg-primary/10 scale-[1.02]"
            : "border-border bg-card hover:border-primary/50 hover:bg-secondary/50"
        }`}
      >
        <div
          className={`mb-6 flex h-16 w-16 items-center justify-center rounded-2xl transition-all duration-300 ${
            isDragging
              ? "bg-primary/20 text-primary"
              : "bg-secondary text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
          }`}
        >
          {isDragging ? (
            <FileText className="h-8 w-8" />
          ) : (
            <Upload className="h-8 w-8" />
          )}
        </div>

        <h2 className="mb-2 text-lg font-semibold text-foreground">
          {isDragging ? "Suelta tu archivo aqui" : "Sube un archivo Markdown"}
        </h2>
        <p className="text-sm text-muted-foreground">
          Arrastra y suelta o haz clic para seleccionar un archivo{" "}
          <span className="font-mono text-primary">.md</span>
        </p>
        <p className="mt-3 text-xs text-muted-foreground/70">
          Soporta Markdown completo + diagramas Mermaid
        </p>

        <input
          ref={inputRef}
          type="file"
          accept=".md,.markdown"
          onChange={handleChange}
          className="sr-only"
        />
      </button>
    </div>
  )
}
