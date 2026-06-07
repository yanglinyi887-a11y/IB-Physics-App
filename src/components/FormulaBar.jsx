import { useState, useEffect, useRef } from "react"

export default function FormulaBar({ onInsert }) {
  const [open, setOpen] = useState(false)
  const [formula, setFormula] = useState("")
  const [preview, setPreview] = useState("")
  const inputRef = useRef(null)

  // Load KaTeX dynamically
  useEffect(() => {
    if (!document.getElementById("katex-css")) {
      const link = document.createElement("link")
      link.id = "katex-css"
      link.rel = "stylesheet"
      link.href = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css"
      document.head.appendChild(link)
    }
    if (!window.katex && !document.getElementById("katex-js")) {
      const script = document.createElement("script")
      script.id = "katex-js"
      script.src = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"
      script.onload = () => renderPreview(formula)
      document.head.appendChild(script)
    }
  }, [])

  function renderPreview(latex) {
    try {
      if (window.katex && latex.trim()) {
        setPreview(window.katex.renderToString(latex.trim(), { throwOnError: false }))
      } else {
        setPreview("")
      }
    } catch {
      setPreview('<span class="text-red-400 text-xs">Invalid formula</span>')
    }
  }

  function handleInsert() {
    if (formula.trim()) {
      onInsert(`$${formula.trim()}$`)
      setFormula("")
      setPreview("")
      setOpen(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="px-2 py-1 bg-zinc-800 border border-zinc-700 rounded text-[10px] text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200 transition-all cursor-pointer"
        title="Insert formula (LaTeX)"
      >
        ∑ Formula
      </button>
    )
  }

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-zinc-300">Insert Formula (LaTeX)</span>
        <button onClick={() => setOpen(false)} className="text-zinc-500 hover:text-zinc-300 text-xs cursor-pointer">✕</button>
      </div>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          autoFocus
          type="text"
          value={formula}
          onChange={e => { setFormula(e.target.value); renderPreview(e.target.value) }}
          onKeyDown={e => { if (e.key === "Enter") handleInsert() }}
          placeholder='e.g. F = \frac{G m_1 m_2}{r^2}'
          className="flex-1 px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-200 placeholder-zinc-600 outline-none focus:border-blue-500 font-mono"
        />
        <button onClick={handleInsert} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-500 cursor-pointer">Insert</button>
      </div>
      {preview && (
        <div className="p-3 bg-zinc-950 rounded-lg flex items-center justify-center min-h-[40px]" dangerouslySetInnerHTML={{ __html: preview }} />
      )}
      <div className="flex gap-1.5 flex-wrap">
        {["x^2", "\\sqrt{x}", "\\frac{a}{b}", "\\pi", "\\theta", "\\Delta", "\\sum", "\\int", "\\pm", "\\cdot"].map(ex => (
          <button key={ex} onClick={() => { setFormula(ex); renderPreview(ex) }} className="px-2 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-[10px] text-zinc-500 hover:text-zinc-300 hover:border-zinc-600 cursor-pointer font-mono">{ex}</button>
        ))}
      </div>
    </div>
  )
}
