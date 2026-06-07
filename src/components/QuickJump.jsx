import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"

const ALL_LINKS = [
  { label: "Dashboard", path: "/dashboard", key: "dashboard" },
  { label: "Home", path: "/home", key: "home" },
  { label: "Topic Wizard", path: "/wizard", key: "wizard" },
  { label: "Workspace", path: "/workspace", key: "workspace" },
  { label: "Settings", path: "/settings", key: "settings" },
  { label: "Trash", path: "/trash", key: "trash" },
]

export default function QuickJump() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [selectedIdx, setSelectedIdx] = useState(0)
  const navigate = useNavigate()

  const filtered = query.trim()
    ? ALL_LINKS.filter(l => l.label.toLowerCase().includes(query.toLowerCase()))
    : ALL_LINKS

  const handleKey = useCallback((e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault()
      setOpen(o => !o)
      setQuery("")
      setSelectedIdx(0)
    }
    if (!open) return
    if (e.key === "Escape") { setOpen(false); return }
    if (e.key === "ArrowDown") { e.preventDefault(); setSelectedIdx(i => Math.min(i + 1, filtered.length - 1)) }
    if (e.key === "ArrowUp") { e.preventDefault(); setSelectedIdx(i => Math.max(i - 1, 0)) }
    if (e.key === "Enter" && filtered[selectedIdx]) {
      navigate(filtered[selectedIdx].path)
      setOpen(false)
    }
  }, [open, filtered, selectedIdx, navigate])

  useEffect(() => {
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [handleKey])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[20vh]" onClick={() => setOpen(false)}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div onClick={e => e.stopPropagation()} className="relative w-[480px] max-w-[90vw] bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800">
          <span className="text-zinc-500">🔍</span>
          <input
            autoFocus
            type="text"
            value={query}
            onChange={e => { setQuery(e.target.value); setSelectedIdx(0) }}
            placeholder="Jump to..."
            className="flex-1 bg-transparent text-zinc-200 text-sm outline-none placeholder-zinc-600"
          />
          <kbd className="text-[10px] px-1.5 py-0.5 bg-zinc-800 rounded text-zinc-500 border border-zinc-700">ESC</kbd>
        </div>
        <div className="max-h-64 overflow-y-auto p-2">
          {filtered.map((link, i) => (
            <button
              key={link.key}
              onClick={() => { navigate(link.path); setOpen(false) }}
              className={"w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all cursor-pointer flex items-center justify-between " + (i === selectedIdx ? "bg-blue-500/10 text-blue-300" : "text-zinc-400 hover:bg-zinc-800/50")}
            >
              <span>{link.label}</span>
              <span className="text-[10px] text-zinc-600">{link.path}</span>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="text-sm text-zinc-600 text-center py-4">No results</p>
          )}
        </div>
        <div className="px-4 py-2 border-t border-zinc-800 text-[10px] text-zinc-600 flex items-center gap-3">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  )
}
