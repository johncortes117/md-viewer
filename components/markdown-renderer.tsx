"use client"

import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeRaw from "rehype-raw"
import { MermaidBlock } from "./mermaid-block"
import type { Components } from "react-markdown"

interface MarkdownRendererProps {
  content: string
}

let mermaidCounter = 0

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  mermaidCounter = 0

  const components: Components = {
    code({ className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || "")
      const lang = match?.[1]
      const codeText = String(children).replace(/\n$/, "")

      if (lang === "mermaid") {
        mermaidCounter++
        return <MermaidBlock code={codeText} id={`block-${mermaidCounter}`} />
      }

      if (lang) {
        return (
          <div className="my-4 overflow-hidden rounded-lg border border-border">
            <div className="flex items-center border-b border-border bg-secondary/50 px-4 py-2">
              <span className="font-mono text-xs text-muted-foreground">
                {lang}
              </span>
            </div>
            <pre className="overflow-x-auto bg-card p-4">
              <code
                className={`font-mono text-sm text-foreground ${className}`}
                {...props}
              >
                {children}
              </code>
            </pre>
          </div>
        )
      }

      return (
        <code
          className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-sm text-primary"
          {...props}
        >
          {children}
        </code>
      )
    },
    h1({ children, ...props }) {
      return (
        <h1
          className="mb-6 mt-10 text-balance border-b border-border pb-4 text-4xl font-bold tracking-tight text-foreground first:mt-0"
          {...props}
        >
          {children}
        </h1>
      )
    },
    h2({ children, ...props }) {
      return (
        <h2
          className="mb-4 mt-8 text-balance border-b border-border/50 pb-3 text-2xl font-semibold tracking-tight text-foreground"
          {...props}
        >
          {children}
        </h2>
      )
    },
    h3({ children, ...props }) {
      return (
        <h3
          className="mb-3 mt-6 text-xl font-semibold text-foreground"
          {...props}
        >
          {children}
        </h3>
      )
    },
    h4({ children, ...props }) {
      return (
        <h4 className="mb-2 mt-4 text-lg font-medium text-foreground" {...props}>
          {children}
        </h4>
      )
    },
    p({ children, ...props }) {
      return (
        <p
          className="mb-4 leading-relaxed text-foreground/85"
          {...props}
        >
          {children}
        </p>
      )
    },
    a({ children, href, ...props }) {
      return (
        <a
          href={href}
          className="font-medium text-primary underline decoration-primary/30 underline-offset-2 transition-colors hover:decoration-primary"
          target="_blank"
          rel="noopener noreferrer"
          {...props}
        >
          {children}
        </a>
      )
    },
    ul({ children, ...props }) {
      return (
        <ul className="mb-4 ml-6 list-disc space-y-1 text-foreground/85" {...props}>
          {children}
        </ul>
      )
    },
    ol({ children, ...props }) {
      return (
        <ol
          className="mb-4 ml-6 list-decimal space-y-1 text-foreground/85"
          {...props}
        >
          {children}
        </ol>
      )
    },
    li({ children, ...props }) {
      return (
        <li className="leading-relaxed" {...props}>
          {children}
        </li>
      )
    },
    blockquote({ children, ...props }) {
      return (
        <blockquote
          className="my-4 border-l-4 border-primary/50 bg-secondary/30 py-2 pl-4 pr-4 italic text-foreground/70"
          {...props}
        >
          {children}
        </blockquote>
      )
    },
    table({ children, ...props }) {
      return (
        <div className="my-4 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm" {...props}>
            {children}
          </table>
        </div>
      )
    },
    thead({ children, ...props }) {
      return (
        <thead className="border-b border-border bg-secondary/50" {...props}>
          {children}
        </thead>
      )
    },
    th({ children, ...props }) {
      return (
        <th
          className="px-4 py-3 text-left font-semibold text-foreground"
          {...props}
        >
          {children}
        </th>
      )
    },
    td({ children, ...props }) {
      return (
        <td className="border-t border-border/50 px-4 py-3 text-foreground/85" {...props}>
          {children}
        </td>
      )
    },
    hr() {
      return <hr className="my-8 border-border" />
    },
    img({ src, alt, ...props }) {
      return (
        <img
          src={src}
          alt={alt || ""}
          className="my-4 max-w-full rounded-lg border border-border"
          {...props}
        />
      )
    },
    pre({ children, ...props }) {
      return <div {...props}>{children}</div>
    },
  }

  return (
    <article className="prose-custom mx-auto max-w-4xl">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </article>
  )
}
