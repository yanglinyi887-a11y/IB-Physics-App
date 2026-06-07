import { useState, useRef, useEffect } from "react"
import { chatWithCoach, searchPapers } from "../lib/ai.js"

export default function PageAIChat({ context, projectSections, visible, onClose }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [searching, setSearching] = useState(false)
  const [papers, setPapers] = useState(null)
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }) }, [messages])
  useEffect(() => { setMessages([]); setPapers(null) }, [context?.label])

  async function send(userMsg) {
    const text = (typeof userMsg === "string" ? userMsg : input).trim()
    if (!text || busy) return
    if (typeof userMsg !== "string") setInput("")
    setMessages(prev => [...prev, { role: "user", content: text }])
    setBusy(true)
    const reply = await chatWithCoach(context, projectSections, messages, text, papers)
    if (reply) setMessages(prev => [...prev, { role: "assistant", content: reply }])
    setBusy(false)
  }

  async function handleResearch() {
    setSearching(true)
    const q = context?.researchQuestion || context?.title || ""
    const results = await searchPapers(q, 5)
    if (results.length > 0) { setPapers(results); send("I found papers. Use them for evidence-based guidance.") }
    else setMessages(prev => [...prev, { role: "assistant", content: "No papers found for your topic." }])
    setSearching(false)
  }

  function handleKeyDown(e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send() } }

  if (!visible) return null

  return (
    <div className="h-full bg-zinc-900/90 flex flex-col">
      <div className="p-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
        <div>
          <h3 className="text-sm font-semibold text-zinc-200">AI Coach</h3>
          <p className="text-[11px] text-zinc-500">{context?.title}</p>
        </div>
        <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 text-lg cursor-pointer">&times;</button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-zinc-500 mb-1">Your IA coach</p>
            <p className="text-xs text-zinc-600 mb-3">{context?.title}</p>
            <button onClick={handleResearch} disabled={searching} className="px-3 py-1.5 bg-blue-500/10 text-blue-400 rounded-lg text-xs font-medium hover:bg-blue-500/20 disabled:opacity-50 cursor-pointer">
              {searching ? "Searching..." : "Search Papers"}
            </button>
          </div>
        )}
        {papers && papers.length > 0 && (
          <div className="p-2 bg-blue-500/5 border border-blue-500/10 rounded-lg">
            <p className="text-xs font-medium text-blue-400 mb-1">{papers.length} papers found</p>
            {papers.map((p, i) => (<p key={i} className="text-[11px] text-blue-400/70 truncate">[{i + 1}] {p.title} ({p.year})</p>))}
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={"text-sm " + (msg.role === "user" ? "text-right" : "")}>
            <div className={msg.role === "user" ? "inline-block bg-blue-600 text-white px-3 py-2 rounded-xl max-w-[90%] text-left" : "inline-block bg-zinc-800 text-zinc-300 px-3 py-2 rounded-xl max-w-[90%]"}>
              {msg.content}
            </div>
          </div>
        ))}
        {busy && (<div className="text-sm"><div className="inline-block bg-zinc-800 text-zinc-500 px-3 py-2 rounded-xl"><span className="inline-flex gap-1"><span className="w-1.5 h-1.5 bg-zinc-600 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} /><span className="w-1.5 h-1.5 bg-zinc-600 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} /><span className="w-1.5 h-1.5 bg-zinc-600 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} /></span></div></div>)}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-zinc-800 shrink-0 space-y-2">
        <div className="flex gap-2">
          <button onClick={handleResearch} disabled={searching} className="px-2 py-1.5 bg-blue-500/10 text-blue-400 rounded-lg text-xs font-medium hover:bg-blue-500/20 disabled:opacity-50 cursor-pointer whitespace-nowrap">
            {searching ? "..." : "Research"}
          </button>
          <input type="text" value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Ask about your IA..." className="flex-1 px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-200 placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 outline-none" />
          <button onClick={() => send()} disabled={busy || !input.trim()} className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 disabled:opacity-40 cursor-pointer whitespace-nowrap">Send</button>
        </div>
      </div>
    </div>
  )
}
