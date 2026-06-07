import { useState, useRef, useEffect } from "react"
import { chatWithCoach } from "../lib/ai.js"

export default function AIChatPanel({ sectionLabel, sectionContent, researchQuestion, visible }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Reset conversation when section changes
  useEffect(() => {
    setMessages([])
    setInput("")
  }, [sectionLabel])

  async function send() {
    const text = input.trim()
    if (!text || busy) return
    setInput("")
    const userMsg = { role: "user", content: text }
    setMessages(prev => [...prev, userMsg])
    setBusy(true)

    const reply = await chatWithCoach(sectionLabel, sectionContent, researchQuestion, messages, text)
    if (reply) {
      setMessages(prev => [...prev, { role: "assistant", content: reply }])
    }
    setBusy(false)
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  if (!visible) return null

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col shrink-0">
      <div className="p-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-500">AI Coach</h3>
        <p className="text-xs text-gray-400 mt-0.5">Ask me about this section</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <p className="text-sm text-gray-400 mb-2">Your IA coach for this section</p>
            <p className="text-xs text-gray-300">Try: "Is my methodology clear?" or "What am I missing?"</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={"text-sm " + (msg.role === "user" ? "text-right" : "")}>
            <div className={
              msg.role === "user"
                ? "inline-block bg-blue-600 text-white px-3 py-2 rounded-xl max-w-[90%] text-left"
                : "inline-block bg-gray-100 text-gray-700 px-3 py-2 rounded-xl max-w-[90%]"
            }>
              {msg.content}
            </div>
          </div>
        ))}

        {busy && (
          <div className="text-sm">
            <div className="inline-block bg-gray-100 text-gray-500 px-3 py-2 rounded-xl">
              <span className="inline-flex gap-1">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-gray-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask your coach..."
            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <button
            onClick={send}
            disabled={busy || !input.trim()}
            className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors cursor-pointer"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  )
}
