import { useState, useEffect } from "react"

// Animated ring score
function RingScore({ score, max = 7, size = 64, stroke = 5 }) {
  const [animPct, setAnimPct] = useState(0)
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const pct = score >= 0 ? Math.min((score / max) * 100, 100) : 0

  useEffect(() => {
    const timer = setTimeout(() => setAnimPct(pct), 100)
    return () => clearTimeout(timer)
  }, [pct])

  const offset = circ - (animPct / 100) * circ
  const color = score >= 6 ? "#10b981" : score >= 4 ? "#f59e0b" : score >= 1 ? "#ef4444" : "#6b7280"

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#27272a" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s ease-out" }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-lg font-bold" style={{ color }}>{score >= 0 ? score : "?"}</span>
      </div>
    </div>
  )
}

// Skeleton shimmer
function SkeletonBlock({ w = "full", h = 12 }) {
  return (
    <div className="animate-pulse rounded" style={{ width: w === "full" ? "100%" : w, height: h, background: "linear-gradient(90deg, #27272a 25%, #3f3f46 50%, #27272a 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite" }}>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
    </div>
  )
}

// Individual review detail that pops in
function DetailRow({ label, content, color, delay }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShow(true), delay)
    return () => clearTimeout(t)
  }, [delay])

  if (!content || (typeof content === "string" && !content.trim())) return null

  return (
    <div className={"transition-all duration-500 " + (show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2")}>
      <span style={{ color }} className="font-medium">{label}:</span>{" "}
      <span className="text-zinc-400">{content}</span>
    </div>
  )
}

const CRITERIA_COLORS = {
  Exploration: { bg: "bg-blue-500/10", border: "border-blue-500/20", text: "text-blue-400" },
  Analysis: { bg: "bg-purple-500/10", border: "border-purple-500/20", text: "text-purple-400" },
  Conclusion: { bg: "bg-emerald-500/10", border: "border-emerald-500/20", text: "text-emerald-400" },
  Evaluation: { bg: "bg-amber-500/10", border: "border-amber-500/20", text: "text-amber-400" },
  Communication: { bg: "bg-cyan-500/10", border: "border-cyan-500/20", text: "text-cyan-400" },
}

export default function ReviewResult({ reviewing, result }) {
  if (reviewing) {
    return (
      <div className="px-5 py-4 bg-purple-500/5 border-b border-purple-500/10 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 rounded-full bg-zinc-800 animate-pulse" />
          <div className="space-y-2 flex-1">
            <SkeletonBlock w="60%" h={14} />
            <SkeletonBlock w="40%" h={10} />
          </div>
        </div>
        <SkeletonBlock w="80%" h={10} />
        <SkeletonBlock h={10} />
        <SkeletonBlock w="90%" h={10} />
        <SkeletonBlock w="70%" h={10} />
        <p className="text-[10px] text-purple-400/50 animate-pulse">AI Coach is reviewing your work...</p>
      </div>
    )
  }

  if (!result) return null

  const cColors = CRITERIA_COLORS[result.criteria] || CRITERIA_COLORS.Exploration
  const passed = result.score >= 5

  return (
    <div className={"px-5 py-4 border-b space-y-2 text-xs " + (passed ? "bg-emerald-500/5 border-emerald-500/10" : "bg-purple-500/5 border-purple-500/10")}>
      {/* Header with ring score + criteria tag */}
      <div className="flex items-center gap-3">
        <RingScore score={result.score} />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className={"text-[10px] px-1.5 py-0.5 rounded border font-medium " + cColors.bg + " " + cColors.border + " " + cColors.text}>
              {result.criteria}
            </span>
            {passed && <span className="text-[10px] text-emerald-400">✅ Passed</span>}
            {!passed && result.score >= 1 && <span className="text-[10px] text-amber-400">⚠ Needs work</span>}
            {result.score <= 0 && <span className="text-[10px] text-red-400">❌ Not ready</span>}
          </div>
        </div>
      </div>

      {/* Details with staggered animation */}
      <div className="space-y-1.5 mt-1">
        <DetailRow label="👍 Strengths" content={result.strengths} color="#10b981" delay={200} />
        <DetailRow label="🔍 Gaps" content={result.gaps} color="#ef4444" delay={400} />
        <DetailRow label="💡 How to fix" content={result.howToFix} color="#3b82f6" delay={600} />
        {/* Fallback for older field names */}
        {!result.gaps && result.weaknesses && <DetailRow label="🔍 To improve" content={result.weaknesses} color="#f59e0b" delay={400} />}
        {!result.howToFix && result.suggestions && <DetailRow label="💡 Suggestions" content={result.suggestions} color="#3b82f6" delay={600} />}
      </div>
    </div>
  )
}
