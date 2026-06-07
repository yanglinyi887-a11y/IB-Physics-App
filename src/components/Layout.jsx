import { useState, useEffect, useRef, useCallback } from "react"
import { useAuth } from "../hooks/useAuth.jsx"
import { useIA } from "../hooks/useIA.jsx"
import { useNavigate } from "react-router-dom"
import { getUserAISettings } from "../lib/ai.js"
import PageAIChat from "./PageAIChat.jsx"
import ParticleBackground from "./ParticleBackground.jsx"
import QuickJump from "./QuickJump.jsx"
import Breadcrumb from "./Breadcrumb.jsx"
import GlobalProgressBar from "./GlobalProgressBar.jsx"
import RubricView from "./RubricView.jsx"
import ProgressTracker from "./ProgressTracker.jsx"

export default function Layout({ children, pageContext }) {
  const { user, signOut } = useAuth()
  const { project, deleteProject } = useIA()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatWidth, setChatWidth] = useState(440)
  const [aiReady, setAiReady] = useState(false)
  const [sidebarHover, setSidebarHover] = useState(false)

  const [btnPos, setBtnPos] = useState(() => {
    const saved = localStorage.getItem("aicoach_btn_pos")
    if (saved) { try { return JSON.parse(saved) } catch {} }
    return { x: window.innerWidth - 80, y: window.innerHeight - 80 }
  })
  const btnDragging = useRef(false)
  const btnOffset = useRef({ x: 0, y: 0 })
  const btnMoved = useRef(false)

  useEffect(() => { getUserAISettings().then(s => setAiReady(!!s)) }, [])

  useEffect(() => {
    localStorage.setItem("aicoach_btn_pos", JSON.stringify(btnPos))
  }, [btnPos])

  function onBtnDown(e) {
    btnDragging.current = true
    btnMoved.current = false
    btnOffset.current = { x: e.clientX - btnPos.x, y: e.clientY - btnPos.y }
    e.preventDefault()
  }

  useEffect(() => {
    function onMove(e) {
      if (!btnDragging.current) return
      btnMoved.current = true
      setBtnPos({ x: Math.max(0, Math.min(window.innerWidth - 140, e.clientX - btnOffset.current.x)), y: Math.max(0, Math.min(window.innerHeight - 60, e.clientY - btnOffset.current.y)) })
    }
    function onUp() { btnDragging.current = false }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp) }
  }, [])

  function handleBtnClick() {
    if (btnMoved.current) { btnMoved.current = false; return }
    setChatOpen(!chatOpen)
  }

  const stages = [
    { num: 0, label: "Topic Discovery", path: "/wizard", emoji: "🔍" },
    { num: 1, label: "Research Design", path: "/workspace", emoji: "📖" },
    { num: 2, label: "Data Analysis", path: "/workspace", emoji: "📊" },
    { num: 3, label: "Conclusion", path: "/workspace", emoji: "✅" },
    { num: 4, label: "Evaluation", path: "/workspace", emoji: "🚀" },
  ]

  function getStageStatus(stageNum) {
    if (!project) return "pending"
    if (project.current_stage > stageNum) return "done"
    if (project.current_stage === stageNum) return "active"
    return "pending"
  }

  function dotColor(status) {
    if (status === "active") return "bg-blue-500 text-white border-blue-500"
    if (status === "done") return "bg-emerald-500 text-white border-emerald-500"
    return "border-zinc-600 text-zinc-500"
  }

  async function handleDelete() {
    if (window.confirm("Delete this IA project?")) { await deleteProject(); navigate("/home") }
    setMenuOpen(false)
  }

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-200">
      <ParticleBackground />
      <QuickJump />
      <ProgressTracker />
      <RubricView />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GlobalProgressBar />
        <Breadcrumb />

        <div className="flex-1 flex overflow-hidden pb-14 lg:pb-0">
          {/* Sidebar */}
          <aside className={"shrink-0 bg-zinc-900/80 backdrop-blur-sm border-r border-zinc-800 flex flex-col transition-all duration-200 overflow-hidden hidden lg:flex " + (sidebarHover ? "w-56" : "w-14")}
            onMouseEnter={() => setSidebarHover(true)} onMouseLeave={() => setSidebarHover(false)}>
            <div className="p-3 border-b border-zinc-800 flex justify-center">
              <h1 className="text-sm font-bold text-blue-400 cursor-pointer" onClick={() => navigate("/home")}>{sidebarHover ? "Physics IA" : "IA"}</h1>
            </div>
            {sidebarHover && (
              <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer text-zinc-400 hover:bg-zinc-800/50 transition-colors w-full">
                <span className="text-sm">📊</span><span className="text-xs">Dashboard</span>
              </button>
            )}
            {sidebarHover && project?.title && <p className="text-[10px] text-zinc-500 px-3 truncate">{project.title}</p>}
            <nav className="flex-1 overflow-y-auto p-2 space-y-1">
              {stages.map((s) => {
                const status = getStageStatus(s.num)
                return (
                  <div key={s.num} onClick={() => navigate(s.path)} className={"flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors " + (sidebarHover ? "" : "justify-center") + " " + (status === "active" ? "bg-blue-500/10 text-blue-400" : status === "done" ? "text-emerald-400" : "text-zinc-500 hover:bg-zinc-800/50")}>
                    <span className={"w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-medium border shrink-0 " + dotColor(status)}>
                      {!sidebarHover ? s.emoji : status === "done" ? "✓" : s.num}
                    </span>
                    {sidebarHover && <span className="text-xs truncate">{s.label}</span>}
                  </div>
                )
              })}
            </nav>
            <div className="p-2 border-t border-zinc-800 relative">
              <button onClick={() => setMenuOpen(!menuOpen)} className={"w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-zinc-800/50 text-xs " + (sidebarHover ? "" : "justify-center")}>
                <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px] font-bold shrink-0">{user?.email?.[0].toUpperCase()}</div>
                {sidebarHover && <span className="truncate text-zinc-400">{user?.email}</span>}
              </button>
              {menuOpen && (
                <div className="absolute bottom-full left-2 right-2 mb-1 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl py-1 z-50">
                  <button onClick={() => { navigate("/settings"); setMenuOpen(false) }} className="w-full text-left px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700">Settings</button>
                  <button onClick={() => { navigate("/trash"); setMenuOpen(false) }} className="w-full text-left px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700">Trash</button>
                  <button onClick={handleDelete} className="w-full text-left px-3 py-1.5 text-xs text-orange-400 hover:bg-zinc-700">Delete Project</button>
                  <button onClick={() => { signOut(); navigate("/auth"); setMenuOpen(false) }} className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-zinc-700">Sign Out</button>
                </div>
              )}
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 overflow-y-auto">{children}</div>

          {/* AI Chat panel */}
          {aiReady && chatOpen && (
            <div className="bg-zinc-900/90 backdrop-blur-sm border-l border-zinc-800 overflow-hidden shrink-0 fixed lg:relative inset-0 lg:inset-auto z-50 lg:z-auto" style={{ width: chatWidth + "px" }}>
              <PageAIChat context={pageContext || { title: "Home", label: "Home", hint: "Ask me how to get started." }} projectSections={project?.sections || {}} visible={true} onClose={() => setChatOpen(false)} />
            </div>
          )}
        </div>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 flex items-center justify-around py-1.5 z-40">
          {[{ label: "Home", path: "/home", emoji: "🏠" },{ label: "Dash", path: "/dashboard", emoji: "📊" },{ label: "Write", path: "/workspace", emoji: "✏️" },{ label: "Settings", path: "/settings", emoji: "⚙️" }].map(tab => (
            <button key={tab.path} onClick={() => navigate(tab.path)} className="flex flex-col items-center gap-0.5 px-3 py-1 text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer">
              <span className="text-sm">{tab.emoji}</span>
              <span className="text-[9px]">{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Floating AI Coach button */}
        {aiReady && (
          <div
            onMouseDown={onBtnDown}
            onClick={handleBtnClick}
            className="fixed z-40 select-none cursor-grab active:cursor-grabbing"
            style={{ left: btnPos.x + "px", top: btnPos.y + "px" }}
          >
            <div className={"flex items-center gap-2 px-4 py-2.5 rounded-full shadow-lg shadow-blue-500/20 transition-all relative " + (chatOpen ? "bg-zinc-700 text-zinc-300" : "bg-blue-600 text-white hover:bg-blue-500 hover:shadow-blue-500/30")}>
              <span className="text-sm">{chatOpen ? "✕" : "✨"}</span>
              {!chatOpen && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse border-2 border-zinc-900" />}
              <span className="text-xs font-medium whitespace-nowrap">{chatOpen ? "Close" : "AI Coach"}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
