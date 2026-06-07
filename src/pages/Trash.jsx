import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useIA } from "../hooks/useIA.jsx"
import Layout from "../components/Layout"

export default function Trash() {
  const navigate = useNavigate()
  const { topicHistory, setTopic, changeTopic } = useIA()
  const [restored, setRestored] = useState(null)

  async function handleRestore(topic) {
    if (!window.confirm("Restore \"" + topic.title + "\"? Current topic will be moved to trash.")) return
    await changeTopic()
    await setTopic(topic.title, topic.rq)
    setRestored(topic.title)
    setTimeout(() => setRestored(null), 3000)
  }

  return (
    <Layout pageContext={{ title: "Trash", label: "Trash", hint: "Restore or review previous topics." }}>
      <div className="max-w-3xl mx-auto p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-zinc-200">Trash</h2>
            <p className="text-zinc-500 text-sm mt-1">Previously used topics</p>
          </div>
          <button onClick={() => navigate("/home")} className="text-sm text-blue-600 hover:underline cursor-pointer">
            Back to Home
          </button>
        </div>

        {restored && (
          <div className="mb-4 p-3 bg-emerald-500/10 border border-green-200 text-emerald-400 text-sm rounded-lg">
            Restored: {restored}
          </div>
        )}

        {topicHistory.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-4xl mb-3">{"\uD83D\uDDD1\uFE0F"}</div>
            <p className="text-zinc-500">Trash is empty. Changed topics will appear here.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {topicHistory.slice().reverse().map((t, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl hover:border-zinc-700 transition-colors">
                <div>
                  <p className="font-medium text-zinc-200">{t.title}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{new Date(t.date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <button onClick={() => handleRestore(t)} className="px-3 py-1.5 text-sm bg-blue-500/10 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer">
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}
