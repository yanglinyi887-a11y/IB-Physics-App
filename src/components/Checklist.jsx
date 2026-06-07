import { useIA } from "../hooks/useIA.jsx"

const ALL_SECTIONS = [
  { key: "title", label: "Title & RQ", stage: "Setup" },
  { key: "1.1", label: "Background", stage: "Exploration" },
  { key: "1.3", label: "Methodology", stage: "Exploration" },
  { key: "1.4", label: "Apparatus", stage: "Exploration" },
  { key: "1.5", label: "Safety", stage: "Exploration" },
  { key: "1.6", label: "Procedure", stage: "Exploration" },
  { key: "2.1", label: "Raw Data", stage: "Analysis" },
  { key: "2.2", label: "Data Processing", stage: "Analysis" },
  { key: "2.3", label: "Graph", stage: "Analysis" },
  { key: "2.4", label: "Constants", stage: "Analysis" },
  { key: "3.1", label: "Results", stage: "Conclusion" },
  { key: "3.2", label: "Comparison", stage: "Conclusion" },
  { key: "3.3", label: "Physics Map", stage: "Conclusion" },
  { key: "4.1", label: "Weaknesses", stage: "Evaluation" },
  { key: "4.2", label: "Eval Analysis", stage: "Evaluation" },
  { key: "4.3", label: "Improvements", stage: "Evaluation" },
  { key: "bibliography", label: "Bibliography", stage: "Evaluation" },
]

export default function Checklist() {
  const { project } = useIA()

  const hasContent = (key) => {
    const v = project?.sections?.[key]
    if (!v) return false
    if (typeof v === "string") return v.trim().length > 20
    return JSON.stringify(v).length > 10
  }

  const done = ALL_SECTIONS.filter(s => hasContent(s.key)).length

  return (
    <div className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-6">
      <h3 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
        ✅ Checklist <span className="text-[10px] text-zinc-500">({done}/{ALL_SECTIONS.length})</span>
      </h3>
      <div className="space-y-1">
        {ALL_SECTIONS.map(s => {
          const done = hasContent(s.key)
          return (
            <div key={s.key} className={"flex items-center gap-2 px-2 py-1.5 rounded text-xs " + (done ? "text-zinc-300" : "text-zinc-600")}>
              <span className={"w-4 h-4 rounded-full border flex items-center justify-center text-[9px] shrink-0 " + (done ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400" : "border-zinc-700")}>
                {done ? "✓" : ""}
              </span>
              <span className="flex-1">{s.label}</span>
              <span className="text-[9px] text-zinc-600">{s.stage.substring(0, 5)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
