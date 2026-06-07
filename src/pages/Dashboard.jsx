import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useIA } from "../hooks/useIA.jsx"
import Checklist from "../components/Checklist.jsx"
import Layout from "../components/Layout"

const SECTIONS = [
  { key: "1.1", label: "Background", stage: 1, criteria: "Exploration" },
  { key: "1.3", label: "Methodology", stage: 1, criteria: "Exploration" },
  { key: "1.4", label: "Apparatus", stage: 1, criteria: "Exploration" },
  { key: "1.5", label: "Safety", stage: 1, criteria: "Exploration" },
  { key: "1.6", label: "Procedure", stage: 1, criteria: "Exploration" },
  { key: "2.1", label: "Raw Data", stage: 2, criteria: "Analysis" },
  { key: "2.2", label: "Processing", stage: 2, criteria: "Analysis" },
  { key: "2.3", label: "Graph", stage: 2, criteria: "Analysis" },
  { key: "2.4", label: "Constants", stage: 2, criteria: "Analysis" },
  { key: "3.1", label: "Results", stage: 3, criteria: "Conclusion" },
  { key: "3.2", label: "Comparison", stage: 3, criteria: "Conclusion" },
  { key: "3.3", label: "Physics Map", stage: 3, criteria: "Conclusion" },
  { key: "4.1", label: "Weaknesses", stage: 4, criteria: "Evaluation" },
  { key: "4.2", label: "Analysis", stage: 4, criteria: "Evaluation" },
  { key: "4.3", label: "Improvements", stage: 4, criteria: "Evaluation" },
  { key: "bibliography", label: "Bibliography", stage: 4, criteria: "Communication" },
]

const CRITERIA_MAX = { Exploration: 6, Analysis: 6, Conclusion: 6, Evaluation: 6, Communication: 4 }

// Simple SVG Ring Chart
function RingChart({ pct, size = 140, stroke = 10 }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ
  const color = pct >= 80 ? "#10b981" : pct >= 50 ? "#f59e0b" : pct >= 25 ? "#f97316" : "#ef4444"
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#27272a" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s ease-out" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-zinc-200">{pct}%</span>
        <span className="text-[10px] text-zinc-500">complete</span>
      </div>
    </div>
  )
}

// Simple SVG Radar/Spider Chart
function RadarChart({ scores, size = 200 }) {
  const criteria = Object.keys(scores)
  const n = criteria.length
  const cx = size / 2
  const cy = size / 2
  const maxR = size / 2 - 30
  const levels = [0.25, 0.5, 0.75, 1.0]

  const toPoint = (i, r) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`
  }

  return (
    <svg width={size} height={size}>
      {/* Background levels */}
      {levels.map(lvl => (
        <polygon key={lvl} points={criteria.map((_, i) => toPoint(i, maxR * lvl)).join(" ")}
          fill="none" stroke="#27272a" strokeWidth="1" />
      ))}
      {/* Axis lines */}
      {criteria.map((_, i) => (
        <line key={i} x1={cx} y1={cy} x2={toPoint(i, maxR).split(",")[0]} y2={toPoint(i, maxR).split(",")[1]}
          stroke="#27272a" strokeWidth="1" />
      ))}
      {/* Data polygon */}
      <polygon points={criteria.map((c, i) => {
        const pct = CRITERIA_MAX[c] ? Math.min(scores[c] / CRITERIA_MAX[c], 1) : 0
        return toPoint(i, maxR * pct)
      }).join(" ")}
        fill="rgba(59,130,246,0.15)" stroke="#3b82f6" strokeWidth="2" />
      {/* Labels */}
      {criteria.map((c, i) => {
        const [x, y] = toPoint(i, maxR + 18).split(",")
        return <text key={c} x={x} y={y} textAnchor="middle" dominantBaseline="middle"
          className="fill-zinc-500" style={{ fontSize: "9px" }}>{c.substring(0, 4)}</text>
      })}
      {/* Dots */}
      {criteria.map((c, i) => {
        const pct = CRITERIA_MAX[c] ? Math.min(scores[c] / CRITERIA_MAX[c], 1) : 0
        const [x, y] = toPoint(i, maxR * pct).split(",")
        return <circle key={c} cx={x} cy={y} r="3" fill="#3b82f6" />
      })}
    </svg>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { project } = useIA()
  const [reviews, setReviews] = useState({})

  useEffect(() => {
    if (project?.sections?._reviews) {
      try { setReviews(JSON.parse(project.sections._reviews)) } catch {}
    }
  }, [project])

  // Calculate stats
  const totalSections = SECTIONS.length
  const completedSections = SECTIONS.filter(s => {
    const content = project?.sections?.[s.key]
    if (!content) return false
    if (typeof content === "string") return content.trim().length > 20
    if (Array.isArray(content)) return content.length > 0
    return true
  }).length
  const pct = Math.round((completedSections / totalSections) * 100)

  // Criteria scores from reviews
  const criteriaScores = { Exploration: 0, Analysis: 0, Conclusion: 0, Evaluation: 0, Communication: 0 }
  const criteriaCounts = { Exploration: 0, Analysis: 0, Conclusion: 0, Evaluation: 0, Communication: 0 }
  Object.entries(reviews).forEach(([key, review]) => {
    if (key.startsWith("_") || !review?.criteria) return
    const c = review.criteria
    if (criteriaScores[c] !== undefined && typeof review.score === "number") {
      criteriaScores[c] += review.score
      criteriaCounts[c]++
    }
  })
  // Average per criteria
  const criteriaAvgs = {}
  Object.keys(criteriaScores).forEach(c => {
    criteriaAvgs[c] = criteriaCounts[c] > 0 ? Math.round(criteriaScores[c] / criteriaCounts[c]) : 0
  })

  // Estimated completion
  const wordsPerDay = 200
  const totalWords = completedSections > 0 ? Math.round((totalSections / Math.max(completedSections, 1)) * 0) : totalSections * 50
  const remainingSections = totalSections - completedSections
  const estMinutes = remainingSections * 25 // 25 min per section
  const estDays = Math.max(1, Math.ceil(estMinutes / 60))

  // Progress by stage
  const stageProgress = [1, 2, 3, 4].map(stage => {
    const stageSections = SECTIONS.filter(s => s.stage === stage)
    const done = stageSections.filter(s => {
      const content = project?.sections?.[s.key]
      if (!content) return false
      if (typeof content === "string") return content.trim().length > 20
      if (Array.isArray(content)) return content.length > 0
      return true
    }).length
    return { stage, done, total: stageSections.length, pct: Math.round((done / stageSections.length) * 100) }
  })

  const stageLabels = { 1: "Exploration", 2: "Analysis", 3: "Conclusion", 4: "Evaluation" }

  return (
    <Layout pageContext={{ title: "Dashboard", label: "Dashboard", hint: "Track your IA progress at a glance." }}>
      <div className="max-w-5xl mx-auto p-6 md:p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-zinc-200">Dashboard</h2>
            {project?.title && <p className="text-sm text-zinc-500 mt-1">{project.title}</p>}
          </div>
          <button onClick={() => navigate("/workspace")} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 transition-all cursor-pointer">
            Continue Writing
          </button>
        </div>

        {/* Top stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Sections Done", value: `${completedSections}/${totalSections}`, color: "text-emerald-400" },
            { label: "Current Stage", value: project?.current_stage ?? 0, color: "text-blue-400" },
            { label: "Est. Days Left", value: `${estDays}d`, color: "text-amber-400" },
            { label: "Min. Today", value: `${Math.round(estMinutes / Math.max(estDays, 1))}m`, color: "text-purple-400" },
          ].map((stat, i) => (
            <div key={i} className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold mb-1" style={{ color: stat.color.replace("text-", "").replace("emerald", "#10b981").replace("blue", "#3b82f6").replace("amber", "#f59e0b").replace("purple", "#a855f7") }}>{stat.value}</p>
              <p className="text-[11px] text-zinc-500">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Charts row */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* Ring chart */}
          <div className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-6 flex flex-col items-center">
            <h3 className="text-sm font-semibold text-zinc-300 mb-4">Overall Completion</h3>
            <RingChart pct={pct} size={160} stroke={12} />
            <p className="text-xs text-zinc-500 mt-3">{remainingSections} sections remaining</p>
          </div>

          {/* Radar chart */}
          <div className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-6 flex flex-col items-center">
            <h3 className="text-sm font-semibold text-zinc-300 mb-4">Criteria Balance</h3>
            <RadarChart scores={criteriaAvgs} size={200} />
            <div className="flex gap-4 mt-2 text-[10px]">
              {Object.entries(criteriaAvgs).map(([c, s]) => (
                <span key={c} className="text-zinc-500">{c.substring(0, 4)}: <b className="text-zinc-300">{s}</b></span>
              ))}
            </div>
          </div>
        </div>

        {/* Stage progress bars */}
        <div className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-6 mb-6">
          <h3 className="text-sm font-semibold text-zinc-300 mb-4">Stage Progress</h3>
          <div className="space-y-3">
            {stageProgress.map(sp => (
              <div key={sp.stage}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-zinc-400">Stage {sp.stage}: {stageLabels[sp.stage]}</span>
                  <span className="text-[10px] text-zinc-500">{sp.done}/{sp.total} · {sp.pct}%</span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-700" style={{ width: sp.pct + "%" }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section list with review scores */}
        <div className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-zinc-300 mb-4">Section Details</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {SECTIONS.map(s => {
              const review = reviews[s.key]
              const hasContent = project?.sections?.[s.key] &&
                (typeof project.sections[s.key] === "string" ? project.sections[s.key].trim().length > 20 : JSON.stringify(project.sections[s.key]).length > 10)
              const score = review?.score
              const scoreColor = score >= 6 ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" :
                score >= 4 ? "bg-amber-500/10 border-amber-500/30 text-amber-400" :
                  score >= 1 ? "bg-red-500/10 border-red-500/30 text-red-400" : "text-zinc-600"
              return (
                <button key={s.key} onClick={() => navigate("/workspace")}
                  className={"text-left p-2.5 rounded-lg border transition-all cursor-pointer " + (hasContent ? "bg-zinc-800/50 border-zinc-700 hover:border-zinc-500" : "bg-zinc-900/30 border-zinc-800/50")}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-medium text-zinc-300 truncate">{s.key}. {s.label}</span>
                    {hasContent && <span className="text-[10px]">✅</span>}
                  </div>
                  {review ? (
                    <span className={"text-[10px] px-1.5 py-0.5 rounded border " + scoreColor}>
                      {score}/7
                    </span>
                  ) : (
                    <span className="text-[10px] text-zinc-600">{hasContent ? "No review" : "Empty"}</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <Checklist />

        {/* Quick tip */}
{/* Quick tip */}
        {estDays > 7 && (
          <div className="mt-6 p-4 bg-amber-500/5 border border-amber-500/10 rounded-xl">
            <p className="text-sm text-amber-300/80">
              ⚡ At your current pace, you'll need ~{estDays} days. Try doing 2 sections per day to finish faster!
            </p>
          </div>
        )}
      </div>
    </Layout>
  )
}
