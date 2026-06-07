import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth.jsx"
import { useIA } from "../hooks/useIA.jsx"
import { getUserAISettings, saveUserAISettings } from "../lib/ai.js"
import { supabase } from "../lib/supabase.js"
import Layout from "../components/Layout"

const PROVIDERS = [
  { name: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },{ name: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  { name: "Qwen", baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-turbo" },
  { name: "Custom", baseUrl: "", model: "" },
]

export default function Settings() {
  const [aiStatus, setAiStatus] = useState("loading")
  const { user } = useAuth()
  const { project, deleteProject } = useIA()
  const navigate = useNavigate()

  const [apiKey, setApiKey] = useState("")
  const [baseUrl, setBaseUrl] = useState(() => { try { const s = localStorage.getItem("ia_ai_settings"); if (s) { const p = JSON.parse(s); return p.baseUrl || "https://api.deepseek.com/v1" } } catch {}; return "https://api.deepseek.com/v1" })
  const [model, setModel] = useState(() => { try { const s = localStorage.getItem("ia_ai_settings"); if (s) { const p = JSON.parse(s); return p.model || "deepseek-chat" } } catch {}; return "deepseek-chat" })
  const [saveMsg, setSaveMsg] = useState("")
  const [saveError, setSaveError] = useState("")
  const [busy, setBusy] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [provider, setProvider] = useState("")
  const [tab, setTab] = useState("ai")
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    getUserAISettings().then(s => {
      if (s) { setApiKey(s.apiKey || ""); setBaseUrl(s.baseUrl); setModel(s.model); setAiStatus("configured") }
      else { setAiStatus("missing") }
    })
    ;
    // Load profile: localStorage first, DB as backup
    const local = localStorage.getItem("onboarding_profile")
    if (local) { try { const p = JSON.parse(local); if (p.onboarding_done) { setProfile(p); return } } catch {} }
    supabase.from("user_profiles").select("*").eq("user_id", user?.id).maybeSingle().then(({ data }) => {
      if (data) { setProfile(data); localStorage.setItem("onboarding_profile", JSON.stringify(data)) }
    })
  }, [user])

  async function detectProvider(apiKey) {
    for (const p of PROVIDERS.slice(0, 3)) {
      try {
        const res = await fetch(p.baseUrl + "/models", { headers: { Authorization: "Bearer " + apiKey } })
        if (res.ok) return { baseUrl: p.baseUrl, model: p.model }
      } catch {}
    }
    return null
  }

  async function handleDetect() {
    if (!apiKey.trim()) return
    setDetecting(true)
    const r = await detectProvider(apiKey.trim())
    if (r) { setBaseUrl(r.baseUrl); setModel(r.model); const f = PROVIDERS.find(p => p.baseUrl === r.baseUrl); if (f) setProvider(f.name) }
    setDetecting(false)
  }

  function handleProviderChange(name) {
    setProvider(name)
    const p = PROVIDERS.find(x => x.name === name)
    if (p && name !== "Custom") { setBaseUrl(p.baseUrl); setModel(p.model) }
    if (name === "Custom") { setBaseUrl(""); setModel("") }
  }

  async function handleSaveAI(e) {
    e.preventDefault()
    setSaveError("")
    setSaveMsg("")
    setBusy(true)
    try {
      await saveUserAISettings(apiKey, baseUrl, model)
      // Double-check it was saved by reading back
      const saved = await getUserAISettings()
      if (saved) { setAiStatus("configured"); setSaveMsg("Saved ✓") }
      else { setSaveError("Save failed - try again"); setAiStatus("missing") }
      setTimeout(() => setSaveMsg(""), 3000)
    } catch (err) {
      setSaveError(err.message)
      setAiStatus("missing")
    }
    setBusy(false)
  }

  async function handleDeleteAccount() {
    if (!window.confirm("PERMANENTLY delete your account and all data? This cannot be undone.")) return
    if (!window.confirm("Really? Type DELETE to confirm.") || window.prompt("Type DELETE:") !== "DELETE") return
    if (project) await deleteProject()
    await user?.delete?.() || alert("Account deletion via API not available. Please contact support.")
    navigate("/auth")
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto p-8">
        <h2 className="text-2xl font-bold text-zinc-200 mb-6">Settings</h2>

        <div className="flex gap-1 mb-6 bg-zinc-800 rounded-lg p-1 w-fit">
          {[
            { key: "ai", label: "AI Coach" },
            { key: "account", label: "Account" },
            { key: "profile", label: "Profile" },
            { key: "data", label: "Data & Privacy" },
          ].map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} className={"px-4 py-2 rounded-md text-sm font-medium transition-all cursor-pointer " + (tab === t.key ? "bg-zinc-900/80 backdrop-blur-sm shadow-sm text-blue-600" : "text-zinc-500 hover:text-zinc-300")}>
              {t.label}
            </button>
          ))}
        </div>

        {tab === "ai" && (
          <form onSubmit={handleSaveAI} className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold text-zinc-200">AI Configuration</h3>
              <span className={"text-[10px] px-2 py-0.5 rounded-full " + (aiStatus === "configured" ? "bg-emerald-500/10 text-emerald-400" : aiStatus === "missing" ? "bg-orange-500/10 text-orange-400" : "bg-zinc-800 text-zinc-500")}>
                {aiStatus === "configured" ? "✓ Key saved" : aiStatus === "missing" ? "⚠ No key" : "Checking..."}
              </span>
            </div>
            <p className="text-sm text-zinc-500 -mt-3">Your API key is stored securely and only used for your IA coaching.</p>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">API Key</label>
              <div className="flex gap-2">
                <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-..." className="flex-1 px-4 py-2.5 border border-zinc-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                <button type="button" onClick={handleDetect} disabled={detecting || !apiKey.trim()} className="px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-40 whitespace-nowrap cursor-pointer">
                  {detecting ? "Detecting..." : "Auto Detect"}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">Provider</label>
              <div className="grid grid-cols-2 gap-2">
                {PROVIDERS.map(p => {
                  const active = provider === p.name || (!provider && p.name === "DeepSeek" && aiStatus === "configured")
                  const connected = active && aiStatus === "configured"
                  return (
                    <button key={p.name} type="button" onClick={() => handleProviderChange(p.name)}
                      className={"p-3 rounded-xl border-2 text-left transition-all cursor-pointer " +
                        (active ? "border-purple-500/50 bg-purple-500/5" : "border-zinc-800 hover:border-zinc-700 bg-zinc-900/50")}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-zinc-200">{p.name}</span>
                        {active && <span className={"w-2 h-2 rounded-full " + (connected ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]" : "bg-amber-400")} />}
                      </div>
                      {p.model && <p className="text-[10px] text-zinc-500 truncate">{p.model}</p>}
                      {p.name === "Custom" && <p className="text-[10px] text-zinc-600">Your own endpoint</p>}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">API Base URL</label>
              <input type="text" value={baseUrl} onChange={e => setBaseUrl(e.target.value)} className="w-full px-4 py-2.5 border border-zinc-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none font-mono" />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Model</label>
              <input type="text" value={model} onChange={e => setModel(e.target.value)} className="w-full px-4 py-2.5 border border-zinc-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none font-mono" />
            </div>

            {saveError && <p className="text-red-500 text-sm bg-red-500/10 p-3 rounded-lg">{saveError}</p>}
            {saveMsg && <p className="text-emerald-400 text-sm bg-emerald-500/10 p-3 rounded-lg">{saveMsg}</p>}

            <button type="submit" disabled={busy || !apiKey.trim()} className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors cursor-pointer">
              {busy ? "Saving..." : saveError ? "Retry" : "Save AI Settings"}
            </button>
          </form>
        )}

        {tab === "account" && (
          <div className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-6 space-y-5">
            <h3 className="font-semibold text-zinc-200">Account</h3>
            <div>
              <label className="block text-sm font-medium text-zinc-500 mb-1">Email</label>
              <p className="text-sm text-zinc-300 bg-zinc-900/50 px-4 py-2.5 rounded-lg">{user?.email || "Unknown"}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-500 mb-1">Member since</label>
              <p className="text-sm text-zinc-300 bg-zinc-900/50 px-4 py-2.5 rounded-lg">{user?.created_at ? new Date(user.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "Unknown"}</p>
            </div>
            <div className="pt-2 border-t border-zinc-800">
              <button onClick={() => { navigate("/auth"); }} className="text-sm text-blue-600 hover:underline cursor-pointer">Change password via login page</button>
            </div>
          </div>
        )}

        {tab === "profile" && (
          <div className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-zinc-200">Your Profile</h3>
              <button onClick={() => { navigate("/onboarding"); }} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-500 cursor-pointer transition-colors">Re-do Onboarding</button>
            </div>
            {profile ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <span className="text-4xl">{profile.avatar}</span>
                  <div>
                    <p className="text-lg font-semibold text-zinc-200">{profile.nickname}</p>
                    <p className="text-sm text-zinc-500">{user?.email}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-zinc-900/50 p-3 rounded-lg">
                    <span className="text-zinc-500 text-xs">Grade</span>
                    <p className="text-zinc-300 mt-0.5 font-medium">{profile.grade || "Not set"}</p>
                  </div>
                  <div className="bg-zinc-900/50 p-3 rounded-lg">
                    <span className="text-zinc-500 text-xs">Physics Level</span>
                    <p className="text-zinc-300 mt-0.5 font-medium">{profile.physics_level || "Not set"}</p>
                  </div>
                </div>
                {profile.subjects?.length > 0 && (
                  <div>
                    <span className="text-xs text-zinc-500">Subjects ({profile.subjects.length})</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {profile.subjects.map(s => <span key={s} className="text-xs bg-zinc-800 px-2 py-0.5 rounded-full text-zinc-300">{s}</span>)}
                    </div>
                  </div>
                )}
                {profile.personality?.length > 0 && (
                  <div>
                    <span className="text-xs text-zinc-500">Learning Style ({profile.personality.length})</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {profile.personality.map(p => <span key={p} className="text-xs bg-purple-500/10 px-2 py-0.5 rounded-full text-purple-300">{p}</span>)}
                    </div>
                  </div>
                )}
                {profile.goals?.length > 0 && (
                  <div>
                    <span className="text-xs text-zinc-500">Goals ({profile.goals.length})</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {profile.goals.map(g => <span key={g} className="text-xs bg-emerald-500/10 px-2 py-0.5 rounded-full text-emerald-300">{g}</span>)}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-sm text-zinc-500 mb-3">No profile yet.</p>
                <button onClick={() => navigate("/onboarding")} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-500 cursor-pointer">Set Up Profile</button>
              </div>
            )}
          </div>
        )}

        {tab === "data" && (
          <div className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-6 space-y-5">
            <h3 className="font-semibold text-zinc-200">Data & Privacy</h3>
            <div className="space-y-3 text-sm text-zinc-400">
              <p>Your IA content is stored securely on Supabase and is only visible to you.</p>
              <p>Your API key is stored in the same database with Row Level Security.</p>
              <p>We do not share, sell, or analyze your data. No tracking, no ads.</p>
            </div>
            <div className="pt-2 border-t border-zinc-800">
              <button onClick={handleDeleteAccount} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors cursor-pointer">
                Delete My Account
              </button>
              <p className="text-xs text-zinc-500 mt-1">Permanently deletes all your data. Cannot be undone.</p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
