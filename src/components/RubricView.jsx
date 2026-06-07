import { useState } from "react"

const RUBRIC = {
  "Exploration": {
    max: 6,
    desc: "Personal engagement, research question, methodology, safety & ethics",
    levels: [
      { score: "5-6", desc: "Clear, focused RQ with strong physics rationale. All variables well-controlled with justification. Thorough safety/ethics." },
      { score: "3-4", desc: "Relevant RQ but lacks physics depth. Some controls mentioned but not justified. Basic safety." },
      { score: "1-2", desc: "Vague RQ. Controls missing or irrelevant. Minimal safety considerations." },
      { score: "0", desc: "Does not meet the standard." },
    ]
  },
  "Analysis": {
    max: 6,
    desc: "Raw data, processing, graphs, uncertainties, interpretation",
    levels: [
      { score: "5-6", desc: "Complete raw data with correct uncertainties. Full sample calc with error propagation. Well-labeled graph with error bars and three-line method. Slope with uncertainty derived." },
      { score: "3-4", desc: "Data present but uncertainties inconsistent. Sample calc present but errors not fully propagated. Graph mostly correct." },
      { score: "1-2", desc: "Incomplete data. Significant errors in processing. Graph poorly labeled or missing." },
      { score: "0", desc: "Does not meet the standard." },
    ]
  },
  "Conclusion": {
    max: 6,
    desc: "Results interpretation, comparison to accepted values, physical meaning",
    levels: [
      { score: "5-6", desc: "Result stated with uncertainty. Compared to accepted value with percentage deviation. Physical meaning of slope and intercept fully explained." },
      { score: "3-4", desc: "Result stated but uncertainty unclear. Comparison made but without context. Partial physical interpretation." },
      { score: "1-2", desc: "Result unclear or incorrect. No meaningful comparison. Superficial interpretation." },
      { score: "0", desc: "Does not meet the standard." },
    ]
  },
  "Evaluation": {
    max: 6,
    desc: "Weaknesses, limitations, realistic improvements",
    levels: [
      { score: "5-6", desc: "3-4 weaknesses identified with phenomenon + mechanism + impact. Actionable, specific improvements linked to each weakness." },
      { score: "3-4", desc: "Weaknesses listed but superficial. Improvements suggested but generic." },
      { score: "1-2", desc: "Only 1-2 trivial weaknesses. Improvements unrealistic or missing." },
      { score: "0", desc: "Does not meet the standard." },
    ]
  },
  "Communication": {
    max: 4,
    desc: "Structure, clarity, bibliography, overall presentation",
    levels: [
      { score: "3-4", desc: "Well-structured, clear language, appropriate terminology. 3-5 credible sources properly cited." },
      { score: "1-2", desc: "Adequate structure but inconsistent formatting. Few sources or poorly cited." },
      { score: "0", desc: "Does not meet the standard." },
    ]
  }
}

export default function RubricView() {
  const [open, setOpen] = useState(false)
  const [activeCriteria, setActiveCriteria] = useState(null)

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-3 z-40 px-3 py-1.5 bg-zinc-900/90 backdrop-blur-sm border border-zinc-700 hover:border-zinc-500 rounded-full text-xs text-zinc-300 transition-all cursor-pointer shadow-lg lg:bottom-3"
      >
        📋 IB Rubric
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={() => setOpen(false)}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div onClick={e => e.stopPropagation()} className="relative w-[420px] h-full bg-zinc-950 border-l border-zinc-800 overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-800 p-4 z-10">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-200">📋 IB Physics IA Rubric</h2>
            <button onClick={() => setOpen(false)} className="text-zinc-500 hover:text-zinc-300 text-lg cursor-pointer">✕</button>
          </div>
        </div>
        <div className="p-4 space-y-3">
          {Object.entries(RUBRIC).map(([name, data]) => (
            <div key={name}>
              <button
                onClick={() => setActiveCriteria(activeCriteria === name ? null : name)}
                className="w-full text-left p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-zinc-200">{name}</span>
                  <span className="text-[10px] text-zinc-500">/{data.max}</span>
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">{data.desc}</p>
              </button>
              {activeCriteria === name && (
                <div className="mt-2 space-y-2 pl-2">
                  {data.levels.map((lvl, i) => (
                    <div key={i} className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/50">
                      <span className="text-[10px] font-bold text-blue-400">{lvl.score}</span>
                      <p className="text-[11px] text-zinc-400 mt-0.5">{lvl.desc}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
