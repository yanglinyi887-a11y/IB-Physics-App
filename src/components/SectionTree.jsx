const SECTIONS_LIST = [
  { key: "title", label: "Title & RQ", stage: 0, step: 0, icon: "🎯" },
  { key: "1.1", label: "Background", stage: 1, step: 1, icon: "📖" },
  { key: "1.3", label: "Methodology", stage: 1, step: 3, icon: "📊" },
  { key: "1.4", label: "Apparatus", stage: 1, step: 4, icon: "🔬" },
  { key: "1.5", label: "Safety", stage: 1, step: 5, icon: "⚠️" },
  { key: "1.6", label: "Procedure", stage: 1, step: 6, icon: "📝" },
  { key: "2.1", label: "Raw Data", stage: 2, step: 1, icon: "📊" },
  { key: "2.2", label: "Processing", stage: 2, step: 2, icon: "🔢" },
  { key: "2.3", label: "Graph", stage: 2, step: 3, icon: "📈" },
  { key: "2.4", label: "Constants", stage: 2, step: 4, icon: "🔍" },
  { key: "3.1", label: "Results", stage: 3, step: 1, icon: "✅" },
  { key: "3.2", label: "Comparison", stage: 3, step: 2, icon: "⚖️" },
  { key: "3.3", label: "Physics Map", stage: 3, step: 3, icon: "🔗" },
  { key: "4.1", label: "Weaknesses", stage: 4, step: 1, icon: "🔎" },
  { key: "4.2", label: "Eval Analysis", stage: 4, step: 2, icon: "🔬" },
  { key: "4.3", label: "Improvements", stage: 4, step: 3, icon: "🚀" },
  { key: "bibliography", label: "Bibliography", stage: 4, step: 4, icon: "📚" },
]

const STAGE_LABELS = { 0: "Setup", 1: "Exploration", 2: "Analysis", 3: "Conclusion", 4: "Evaluation" }

export default function SectionTree({ activeSection, reviews, project, onSelect, collapsed, onToggle }) {
  const getStatus = (key) => {
    if (activeSection === key) return "active"
    const content = project?.sections?.[key]
    const hasContent = content && (typeof content === "string" ? content.trim().length > 20 : JSON.stringify(content).length > 10)
    if (hasContent) return "written"
    return "empty"
  }

  const getScoreColor = (key) => {
    const rev = reviews[key]
    if (!rev || typeof rev.score !== "number" || rev.score < 0) return null
    if (rev.score >= 6) return "text-emerald-400"
    if (rev.score >= 4) return "text-amber-400"
    return "text-red-400"
  }

  // Group by stage
  const stages = {}
  SECTIONS_LIST.forEach(s => {
    if (!stages[s.stage]) stages[s.stage] = []
    stages[s.stage].push(s)
  })

  return (
    <div className={"h-full bg-zinc-900/60 border-r border-zinc-800 flex flex-col transition-all duration-300 overflow-hidden " + (collapsed ? "w-10" : "w-52")}>
      {/* Toggle button */}
      <button onClick={onToggle} className="p-2 border-b border-zinc-800 text-zinc-500 hover:text-zinc-300 text-xs flex justify-center cursor-pointer shrink-0">
        {collapsed ? "☰" : "✕"}
      </button>

      {!collapsed && (
        <div className="flex-1 overflow-y-auto p-2 space-y-3">
          {Object.entries(stages).map(([stage, sections]) => (
            <div key={stage}>
              <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-wider px-2 mb-1">
                {STAGE_LABELS[stage]}
              </p>
              {sections.map(s => {
                const status = getStatus(s.key)
                const scoreColor = getScoreColor(s.key)
                const rev = reviews[s.key]
                return (
                  <button
                    key={s.key}
                    onClick={() => onSelect(s.key)}
                    className={"w-full text-left px-2 py-1.5 rounded-md flex items-center gap-2 text-xs transition-all cursor-pointer " +
                      (status === "active" ? "bg-blue-500/10 border border-blue-500/20 text-blue-300" :
                       status === "written" ? "text-zinc-300 hover:bg-zinc-800/50" : "text-zinc-600 hover:bg-zinc-800/30")}
                  >
                    <span className="text-[11px] shrink-0">{s.icon}</span>
                    <span className="truncate flex-1">{s.label}</span>
                    {status === "written" && !rev && <span className="text-[9px] text-emerald-600 shrink-0">✓</span>}
                    {rev && rev.score >= 0 && (
                      <span className={"text-[9px] font-bold shrink-0 " + scoreColor}>{rev.score}/7</span>
                    )}
                    {status === "active" && <span className="w-1 h-4 bg-blue-400 rounded-full shrink-0" />}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
