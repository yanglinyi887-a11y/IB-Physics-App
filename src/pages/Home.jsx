import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useIA } from "../hooks/useIA.jsx"
import { autoSetupFromEnv } from "../lib/ai.js"
import { supabase } from "../lib/supabase.js"
import Layout from "../components/Layout"

const entries = [
  { id: "A", title: "I do not have a topic yet", desc: "Start from scratch. I will guide you through discovering and refining your research question.", action: "Find My Topic", color: "bg-blue-500/10 border-blue-200 hover:border-blue-400", icon: "\uD83D\uDD0D" },
  { id: "B", title: "I already have a topic", desc: "Skip discovery and jump straight into writing your IA with structured guidance.", action: "Start Writing", color: "bg-emerald-500/10 border-green-200 hover:border-green-400", icon: "\u270D\uFE0F" },
  { id: "C", title: "I have a draft", desc: "Upload your .docx and I will review it section by section with actionable feedback.", action: "Review My Draft", color: "bg-purple-500/10 border-purple-200 hover:border-purple-400", icon: "\uD83D\uDCC4" },
  { id: "D", title: "Something else", desc: "Got a specific question? Tell me what you need and I will meet you where you are.", action: "Let us Talk", color: "bg-amber-500/10 border-amber-200 hover:border-amber-400", icon: "\uD83D\uDCAC" },
]

export default function Home() {
  const navigate = useNavigate()
  const { project, changeTopic, topicHistory, loadProject } = useIA()
  const [showHistory, setShowHistory] = useState(false)
  const [setupDone, setSetupDone] = useState(false)

  useEffect(() => {
    async function init() {
      // Check localStorage first (always works), then DB as backup
      let onboarded = false
      const local = localStorage.getItem("onboarding_profile")
      if (local) { try { const p = JSON.parse(local); if (p.onboarding_done) onboarded = true } catch {} }
      if (!onboarded) {
        try {
          const uid = (await supabase.auth.getUser()).data.user?.id
          if (uid) {
            const { data } = await supabase.from("user_profiles").select("onboarding_done").eq("user_id", uid).maybeSingle()
            if (data?.onboarding_done) {
              onboarded = true
              // Sync back to localStorage so future checks are instant
              localStorage.setItem("onboarding_profile", JSON.stringify(data))
            }
          }
        } catch {}
      }
      if (!onboarded) { navigate("/onboarding"); return }
      autoSetupFromEnv().then(() => setSetupDone(true))
    }
    init()
  }, [])

  function handleEntry(entryId) {
    if (entryId === "A") navigate("/wizard")
    else if (entryId === "B") navigate("/workspace")
    else if (entryId === "C") navigate("/workspace")
    else navigate("/workspace")
  }

  async function handleChangeTopic() {
    if (window.confirm("Change your topic? Your current writing will be saved in history.")) {
      await changeTopic()
      navigate("/wizard")
    }
  }

  return (
    <Layout pageContext={{ title: "Home", label: "Home", content: "", researchQuestion: "", hint: "Help me decide where to start." }}>
      <div className="max-w-4xl mx-auto p-8">
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-zinc-200 font-display">Welcome back</h2>
          {project?.title && (
            <div className="mt-2 flex items-center gap-3">
              <p className="text-zinc-500">
                <span className="font-medium text-zinc-300">{project.title}</span>
                {" \u00B7 "}Stage {project.current_stage}, Step {project.current_step}
              </p>
              <button onClick={handleChangeTopic} className="text-xs px-3 py-1 rounded-full border border-orange-300 text-orange-400 hover:bg-orange-500/10 transition-colors cursor-pointer">
                Change Topic
              </button>
              {topicHistory.length > 0 && (
                <button onClick={() => setShowHistory(!showHistory)} className="text-xs px-3 py-1 rounded-full border border-zinc-700 text-zinc-500 hover:bg-zinc-800/50 transition-colors cursor-pointer">
                  {showHistory ? "Hide History" : "History (" + topicHistory.length + ")"}
                </button>
              )}
            </div>
          )}
        </div>

        {showHistory && topicHistory.length > 0 && (
          <div className="mb-8 p-4 bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl">
            <h3 className="text-sm font-semibold text-zinc-400 mb-3">Previous Topics</h3>
            <div className="space-y-2">
              {topicHistory.slice().reverse().map((t, i) => (
                <div key={i} className="flex items-center justify-between text-sm py-1.5 px-3 bg-zinc-900/50 rounded-lg">
                  <span className="text-zinc-300">{t.title}</span>
                  <span className="text-xs text-zinc-500">{new Date(t.date).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-zinc-400 mb-6 text-lg">Where would you like to start?</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entries.map((entry) => (
            <button key={entry.id} onClick={() => handleEntry(entry.id)} className={"text-left p-6 rounded-xl border-2 transition-all duration-200 group cursor-pointer " + entry.color}>
              <div className="flex items-start gap-4">
                <span className="text-3xl">{entry.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-zinc-500 bg-zinc-900/80 backdrop-blur-sm px-2 py-0.5 rounded-full border">{entry.id}</span>
                    <h3 className="font-semibold text-zinc-200">{entry.title}</h3>
                  </div>
                  <p className="text-sm text-zinc-500 mb-3">{entry.desc}</p>
                  <span className="text-sm font-medium text-blue-600 group-hover:underline">{entry.action} {"\u2192"}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </Layout>
  )
}
