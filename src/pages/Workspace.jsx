import { useState, useMemo, useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useIA } from "../hooks/useIA.jsx"
import FormulaBar from "../components/FormulaBar.jsx"
import DataTableEditor from "../components/DataTableEditor.jsx"
import PDFPreview from "../components/PDFPreview.jsx"
import ReviewResult from "../components/ReviewResult.jsx"
import SectionTree from "../components/SectionTree.jsx"
import { reviewSection } from "../lib/ai.js"
import { supabase } from "../lib/supabase.js"
import Layout from "../components/Layout"
import { Document, Packer, Paragraph, HeadingLevel } from "docx"
import { saveAs } from "file-saver"

const CRITERIA_EXPLAIN = {
  "Exploration": "Section 1: Your topic's personal significance, scientific context, and methodology. Worth 6 marks.",
  "Analysis": "Section 2: Raw data, processing, graphs, and uncertainty analysis. Worth 6 marks.",
  "Conclusion": "Section 3: Interpreting results, comparing to accepted values, physical meaning.",
  "Evaluation": "Section 4: Weaknesses, limitations, and realistic improvements. Worth 6 marks.",
  "Communication": "Bibliography and overall presentation clarity. Worth 4 marks.",
}

const SCORING = {
  "title": { criteria: "Exploration", pts: "0/6", tip: "Clear title + focused research question", icon: "🎯" },
  "1.1": { criteria: "Exploration", pts: "2/6", tip: "Focused RQ + physics context", icon: "📖" },
  "1.2": { criteria: "Exploration", pts: "2/6", tip: "IV/DV/CV clearly defined", icon: "📊" },
  "1.3": { criteria: "Exploration", pts: "2/6", tip: "Control justifications, linked to physics", icon: "⚙️" },
  "1.4": { criteria: "Exploration", pts: "1/6", tip: "Complete equipment list + setup", icon: "🔬" },
  "1.5": { criteria: "Exploration", pts: "1/6", tip: "Specific, actionable safety", icon: "⚠️" },
  "1.6": { criteria: "Exploration", pts: "2/6", tip: "Passive voice, instrument-action-purpose", icon: "📝" },
  "2.1": { criteria: "Analysis", pts: "1/6", tip: "Raw data + uncertainties", icon: "📊" },
  "2.2": { criteria: "Analysis", pts: "2/6", tip: "Sample calc + error propagation", icon: "🔢" },
  "2.3": { criteria: "Analysis", pts: "2/6", tip: "Graph + error bars + three-line", icon: "📈" },
  "2.4": { criteria: "Analysis", pts: "1/6", tip: "Slope with uncertainty, constant", icon: "🔍" },
  "3.1": { criteria: "Conclusion", pts: "N/A", tip: "X +/- dX [units] vs accepted", icon: "✅" },
  "3.2": { criteria: "Conclusion", pts: "N/A", tip: "Deviation vs uncertainty", icon: "⚖️" },
  "3.3": { criteria: "Conclusion", pts: "N/A", tip: "Physical mapping: slope, intercept", icon: "🔗" },
  "4.1": { criteria: "Evaluation", pts: "2/6", tip: "3-4 weaknesses as table", icon: "📖" },
  "4.2": { criteria: "Evaluation", pts: "2/6", tip: "Phenomenon + mechanism + impact", icon: "💡" },
  "4.3": { criteria: "Evaluation", pts: "2/6", tip: "Actionable improvement per weakness", icon: "🚀" },
  "bibliography": { criteria: "Communication", pts: "1/4", tip: "3-5 credible sources", icon: "📚" },
}

const GUIDES = {
  "title": { heading: "Title and Research Question", items: ["Write a clear, focused title for your IA.", "State your research question: How does [IV] affect [DV] for [system]?", "List 3-5 keywords related to your investigation."] },
  "1.1": { heading: "Background", items: ["Explain why this investigation matters in physics.", "Provide 2-3 sentences of physics context.", "Connect to the theory or formula you will test."] },
  "1.3": { heading: "Methodology and Controls", items: ["For each controlled variable, explain HOW you will keep it constant.", "For each, explain WHY it must be constant (physics rationale).", "Describe your overall experimental approach."] },
  "1.4": { heading: "Apparatus and Setup", items: ["List every instrument with its specification (range, precision).", "Describe your experimental setup. Include environmental factors.", "Mention any preliminary adjustments or calibrations."] },
  "1.5": { heading: "Safety, Ethical and Environmental", items: ["List specific safety precautions tied to YOUR experiment.", "No generic statements like (wear goggles).", "Address ethical and environmental concerns if applicable."] },
  "1.6": { heading: "Procedure", items: ["Write in third-person passive voice.", "Each step: instrument, action, purpose.", "Target: 300-400 words.", "Example: The stopwatch (0.01s) was used to measure..."] },
  "2.1": { heading: "Raw Data", items: ["Write 2-3 sentences of qualitative observations.", "Present raw data in a table: Quantity | Symbol | Unit | +/- Uncertainty.", "Data precision must match uncertainty digits.", "Flag outliers and footnote: Excluded from mean calculation."] },
  "2.2": { heading: "Data Processing", items: ["Show sample calculation for the first data row.", "Full mathematical derivation: mean, linearization transforms.", "Propagate uncertainties. Retain 2 significant figures.", "Present processed data table with uncertainty columns."] },
  "2.3": { heading: "Graph Analysis", items: ["Descriptive title, axes labeled with symbol and unit.", "Error bars on every data point (horizontal AND vertical).", "Three-Line Method: best-fit, max-slope, min-slope.", "Max-slope: bottom of first error bar to top of last.", "Min-slope: top of first error bar to bottom of last."] },
  "2.4": { heading: "Preliminary Conclusion", items: ["State best slope with uncertainty.", "delta_slope = (slope_max - slope_min) / 2.", "Back-solve for the physical constant.", "State and interpret the y-intercept.", "If non-zero intercept when theory predicts zero: flag for Evaluation."] },
  "3.1": { heading: "Quantitative Assertion", items: ["State result as: X = ... +/- ... [units].", "Compare to accepted value: X_accepted = ... [units].", "Cite the source of the accepted value."] },
  "3.2": { heading: "Deviation Analysis", items: ["Calculate percentage deviation.", "Compare deviation against your uncertainty.", "Deviation < uncertainty? result agrees within error.", "Deviation > uncertainty? systematic error(s) present."] },
  "3.3": { heading: "Physical Mapping", items: ["What physical constant did slope give you?", "What does the y-intercept represent physically?", "If theory predicts zero intercept, does your data support that?", "Explain the physical meaning of ALL fit parameters."] },
  "4.1": { heading: "Error Identification", items: ["List 3-4 specific weaknesses in a table.", "Columns: Weakness | Type | Effect on Result", "Types: Random error, Systematic error, or Limitation.", "Be specific to YOUR experiment, not generic IA problems."] },
  "4.2": { heading: "Limitation Analysis", items: ["For each weakness: what phenomenon caused it?", "What is the physical mechanism?", "What was the impact on the result? (overestimate/underestimate?)", "Show you understand the physics behind each error."] },
  "4.3": { heading: "Improvements", items: ["For each weakness, propose an actionable improvement.", "Specify new equipment, changed procedure, or added measurement.", "Explain HOW each improvement reduces the specific error.", "No vague suggestions like \"be more careful\"."] },
  "bibliography": { heading: "Bibliography", items: ["List 3-5 credible sources in a consistent format.", "Include at least one physics textbook or peer-reviewed paper.", "Cite your accepted value source.", "Format: APA or MLA, consistent throughout."] },
}

const SECTIONS = [
  { key: "title", label: "Title & RQ", stage: 1, step: 0 },
  { key: "1.1", label: "1.1 Background", stage: 1, step: 1 },
  { key: "1.2", label: "1.2 Variables", stage: 1, step: 2 },
  { key: "1.3", label: "1.3 Methodology", stage: 1, step: 3 },
  { key: "1.4", label: "1.4 Apparatus", stage: 1, step: 4 },
  { key: "1.5", label: "1.5 Safety Ethics", stage: 1, step: 5 },
  { key: "1.6", label: "1.6 Procedure", stage: 1, step: 6 },
  { key: "2.1", label: "2.1 Raw Data", stage: 2, step: 1 },
  { key: "2.2", label: "2.2 Processing", stage: 2, step: 2 },
  { key: "2.3", label: "2.3 Graph", stage: 2, step: 3 },
  { key: "2.4", label: "2.4 Prelim Conclusion", stage: 2, step: 4 },
  { key: "3.1", label: "3.1 Result", stage: 3, step: 1 },
  { key: "3.2", label: "3.2 Deviation", stage: 3, step: 2 },
  { key: "3.3", label: "3.3 Mapping", stage: 3, step: 3 },
  { key: "4.1", label: "4.1 Errors", stage: 4, step: 1 },
  { key: "4.2", label: "4.2 Limitations", stage: 4, step: 2 },
  { key: "4.3", label: "4.3 Improvements", stage: 4, step: 3 },
  { key: "bibliography", label: "Bibliography", stage: 4, step: 4 },
]

export default function Workspace() {
  const navigate = useNavigate()
  const { project, loading, error, saveSection, updateProgress, loadProject } = useIA()
  const [activeSection, setActiveSection] = useState("title")
  const [content, setContent] = useState("")
  const reviewingRef = useRef(false)
  const [saving, setSaving] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [reviewResult, setReviewResult] = useState(null)
  const [wordCount, setWordCount] = useState(0)
  const [reviews, setReviews] = useState({})
  const [nextPopup, setNextPopup] = useState(false)
  const [showGuide, setShowGuide] = useState(true)
  const [criteriaHint, setCriteriaHint] = useState(null)
  const [exportHint, setExportHint] = useState(false)
  const [exportTooltipPos, setExportTooltipPos] = useState({ x: 0, y: 0 })
  const [treeCollapsed, setTreeCollapsed] = useState(true)
  const [showPDF, setShowPDF] = useState(false)

  useEffect(() => { setWordCount(content.trim() ? content.trim().split(/\s+/).length : 0) }, [content])

  useEffect(() => {
    if (reviewingRef.current) return
    if (project?.sections) {
      const val = project.sections[activeSection]
      setContent(typeof val === "string" ? (val || "") : (val ? JSON.stringify(val) : ""))
      try { setReviews(JSON.parse(project.sections._reviews || "{}")) } catch { setReviews({}) }
      setShowGuide(true)
    }
  }, [activeSection, project])

  const guide = GUIDES[activeSection]

  async function switchSection(key) {
    if (content !== ((project?.sections?.[activeSection]) || "")) await saveSection(activeSection, content)
    setActiveSection(key)
    setNextPopup(false)
    setReviewResult(null)
  }

  async function handleSave() {
    setSaving(true)
    await saveSection(activeSection, content)
    if (currentSection) await updateProgress(currentSection.stage, currentSection.step)
    setTimeout(() => setSaving(false), 500)
  }

  async function handleAIReview() {
    reviewingRef.current = true
    setReviewing(true)
    setReviewResult(null)
    // Save current content first so it is not lost on re-render
    await saveSection(activeSection, content)
    const result = await reviewSection({ title: "Stage " + (currentSection?.stage || "") + ": " + (currentSection?.label || ""), stage: "Stage " + (currentSection?.stage || ""), label: currentSection?.label || "", content: content, researchQuestion: project?.research_question || "" }, project?.sections || {})
    if (result) { setReviewResult(result); const updated = { ...reviews, [activeSection]: result }; setReviews(updated); await saveSection("_reviews", JSON.stringify(updated)) }
    else { setReviewResult({ score: -1, criteria: "No AI key configured", strengths: "", weaknesses: "", suggestions: "Go to Settings and add your OpenAI / DeepSeek / Qwen API key to enable AI reviews." }) }
    reviewingRef.current = false
    setReviewing(false)
  }

  function isLocked(key) {
    const idx = SECTIONS.findIndex(s => s.key === key)
    if (idx <= 0) return false
    const prevReview = reviews[SECTIONS[idx - 1].key]
    if (!prevReview) return true
    return prevReview.score < 5
  }

  function handleNext() {
    const rev = reviews[activeSection]
    if (!rev || rev.score < 5) { setNextPopup(true); setTimeout(() => setNextPopup(false), 3000); return }
    if (currentIndex < SECTIONS.length - 1) switchSection(SECTIONS[currentIndex + 1].key)
  }

  const currentSection = useMemo(() => SECTIONS.find(s => s.key === activeSection), [activeSection])
  const currentIndex = useMemo(() => SECTIONS.findIndex(s => s.key === activeSection), [activeSection])
  const locked = isLocked(activeSection)
  const currentReview = reviews[activeSection]
  const hasPassed = currentReview && currentReview.score >= 5
  const sc = SCORING[activeSection]

  function goPrev() { if (currentIndex > 0) switchSection(SECTIONS[currentIndex - 1].key) }

  async function handleExport() {
    if (!project) return
    const sections = project.sections || {}
    const children = [new Paragraph({ text: project.title || "Physics IA", heading: HeadingLevel.HEADING_1, alignment: "center" }), new Paragraph({ text: project.research_question || "", alignment: "center", spacing: { after: 400 } })]
    for (const s of SECTIONS) { if (s.key === "title") continue; const val = sections[s.key]; if (!val || (typeof val === "string" && !val.trim())) continue; children.push(new Paragraph({ text: s.label, heading: HeadingLevel.HEADING_2, spacing: { before: 300 } })); if (typeof val === "string") val.split("\n").forEach(line => children.push(new Paragraph({ text: line, spacing: { after: 60 } }))) }
    saveAs(await Packer.toBlob(new Document({ sections: [{ children }] })), (project.title || "physics-ia") + ".docx")
  }

  const stages = [1, 2, 3, 4]

  if (loading) return (<Layout><div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-2 border-zinc-700 border-t-blue-500 rounded-full animate-spin mx-auto" /><p className="text-zinc-500 text-sm mt-3">Loading...</p></div>{showPDF && <PDFPreview onClose={() => setShowPDF(false)} />}
    </Layout>)
  if (error || !project) return (<Layout><div className="flex items-center justify-center h-full"><div className="text-center"><p className="text-red-400 text-sm mb-4">{error || "Could not load project."}</p><button onClick={loadProject} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm cursor-pointer btn-3d">Retry</button></div></div>{showPDF && <PDFPreview onClose={() => setShowPDF(false)} />}
    </Layout>)

  return (
    <Layout currentStage={currentSection?.stage} pageContext={{ title: "Stage " + (currentSection?.stage || "") + ": " + (currentSection?.label || "Workspace"), stage: "Stage " + (currentSection?.stage || ""), label: currentSection?.label || "", content: content, researchQuestion: project?.research_question || "", hint: "Review my writing." }}>
      <div className="flex h-full">
        {/* LEFT SIDEBAR */}
        <div className="w-52 bg-zinc-900/60 backdrop-blur-sm border-r border-zinc-800 overflow-y-auto shrink-0">
          <div className="p-3 border-b border-zinc-800">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Sections</h3>
            </div>
            <div className="relative">
              <button
                onClick={handleExport}
                onMouseEnter={(e) => { const r = e.currentTarget.getBoundingClientRect(); setExportTooltipPos({ x: r.right + 8, y: r.top }); setExportHint(true) }}
                onMouseLeave={() => setExportHint(false)}
                className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-[11px] font-medium hover:bg-emerald-500/20 cursor-pointer transition-all"
              >
                <span>📥</span>
                <span>Export .docx</span>
              </button>
              <button onClick={() => setShowPDF(true)} className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-lg text-[11px] font-medium hover:bg-blue-500/20 cursor-pointer transition-all">
                <span>📄</span>
                <span>Preview PDF</span>
              </button>
              {exportHint && (
                <div className="fixed px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl text-xs text-zinc-300 whitespace-nowrap z-50 pointer-events-none" style={{ left: exportTooltipPos.x + "px", top: exportTooltipPos.y + "px" }}>
                  Download your IA as a Word document (.docx) to submit or share.
                </div>
              )}
            </div>
          </div>
          {stages.map(stage => (
            <div key={stage}>
              <div className="px-3 py-1.5 bg-zinc-900/80"><span className="text-[10px] font-bold text-zinc-500">Stage {stage}</span></div>
              {SECTIONS.filter(s => s.stage === stage).map(s => {
                const rev = reviews[s.key]; const passed = rev && rev.score >= 5; const lck = isLocked(s.key)
                return (
                  <button key={s.key} onClick={() => { if (!lck) switchSection(s.key) }} className={"w-full text-left px-3 py-1.5 text-xs border-l-2 transition-all " + (lck ? "border-transparent text-zinc-600 cursor-not-allowed" : activeSection === s.key ? "border-blue-500 bg-blue-500/10 text-blue-400 cursor-pointer" : "border-transparent text-zinc-400 hover:bg-zinc-800/50 cursor-pointer")}>
                    <div className="flex items-center gap-1.5">
                      <span className={"w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] shrink-0 " + (passed ? "bg-emerald-500 text-white" : lck ? "bg-zinc-800 text-zinc-600" : "bg-zinc-800 text-zinc-500")}>{passed ? "✓" : lck ? "🔒" : ""}</span>
                      {s.label}
                    </div>
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        {/* MAIN CONTENT */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top bar */}
          <div className="px-5 py-3 border-b border-zinc-800 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <h2 className="font-semibold text-zinc-200 text-sm font-display">
                {sc?.icon && <span className="mr-1.5">{sc.icon}</span>}
                {currentSection?.label}
              </h2>
              {sc && (
                <div className="relative">
                  <span
                    className="text-[10px] px-2 py-0.5 bg-yellow-500/10 text-yellow-400 rounded-full cursor-help flex items-center gap-1"
                    onMouseEnter={() => setCriteriaHint(sc.criteria)}
                    onMouseLeave={() => setCriteriaHint(null)}
                  >
                    {sc.criteria} <span className="text-zinc-600">↗</span>
                  </span>
                  {criteriaHint === sc.criteria && (
                    <div className="absolute top-full left-0 mt-1 px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl text-xs text-zinc-300 w-56 z-50 pointer-events-none">
                      {CRITERIA_EXPLAIN[sc.criteria]}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className={"text-[10px] " + (wordCount > 400 ? "text-orange-400" : "text-zinc-500")}>{wordCount}w</span>
              <button onClick={handleSave} disabled={saving} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-500 disabled:opacity-50 cursor-pointer btn-3d">💾 {saving ? "Saved" : "Save"}</button>
            </div>
          </div>

          {/* Status bars */}
          {locked && (<div className="px-5 py-2.5 bg-orange-500/5 border-b border-orange-500/10 text-xs text-orange-400">🔒 Locked. Pass previous section to unlock.</div>)}
          {hasPassed && !reviewResult && (<div className="px-5 py-2 bg-emerald-500/5 border-b border-emerald-500/10 text-xs text-emerald-400">✅Passed ({currentReview.score}/7)</div>)}
          {reviewResult && (
            <div className="px-5 py-3 bg-purple-500/5 border-b border-purple-500/10 space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <span className={"font-bold px-2 py-0.5 rounded-full text-white text-[11px] " + (reviewResult.score >= 5 ? "bg-emerald-500" : reviewResult.score >= 4 ? "bg-yellow-500" : "bg-red-500")}>{reviewResult.score}/7</span>
                <span className="text-purple-300">{reviewResult.criteria}</span>
              </div>
              {reviewResult.strengths && <div><span className="text-emerald-400">Strengths:</span> <span className="text-zinc-400">{reviewResult.strengths}</span></div>}
              {reviewResult.weaknesses && <div><span className="text-orange-400">To improve:</span> <span className="text-zinc-400">{reviewResult.weaknesses}</span></div>}
              {reviewResult.suggestions && <div><span className="text-blue-400">Suggestions:</span> <span className="text-zinc-400">{reviewResult.suggestions}</span></div>}
            </div>
          )}

          {/* Content area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Template panel - LOCKED */}
            {guide && (
              <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden select-none">
                <button
                  onClick={() => setShowGuide(!showGuide)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                >
                  <span className="font-medium tracking-wide uppercase flex items-center gap-2">
                    <span className="text-zinc-600">📝</span>
                    Format Template ▲<span className="text-zinc-600 font-normal">locked, cannot be edited</span>
                  </span>
                  <span>{showGuide ? "\u25BC" : "\u25B2"}</span>
                </button>
                {showGuide && (
                  <div className="px-4 pb-3 space-y-1">
                    {guide.items.map((item, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-zinc-500">
                        <span className="text-zinc-700 mt-0.5 shrink-0">{i + 1}.</span>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* User input area */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 font-medium">✏️ Your Writing</span>
                <FormulaBar onInsert={f => setContent(content + f)} />
                <span className="text-[10px] text-zinc-600">—edit below</span>
              </div>
              {activeSection === "2.1" ? (
                <DataTableEditor content={content} onChange={setContent} />
              ) : activeSection === "1.2" ? (
                <div className="bg-zinc-900/50 border border-zinc-700 rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead><tr className="bg-zinc-800/50"><th className="py-2 px-2 text-left text-zinc-400">Role</th><th className="py-2 px-2 text-left text-zinc-400">Variable Name</th><th className="py-2 px-2 text-left text-zinc-400">How Measured/Controlled</th></tr></thead>
                    <tbody>
                      {["iv", "dv"].map(type => { let parsed = {}; try { parsed = JSON.parse(content || "{}") } catch {}; return (<tr key={type} className="border-b border-zinc-800"><td className="py-2.5 px-2"><span className={"text-[11px] font-semibold px-1.5 py-0.5 rounded " + (type === "iv" ? "text-blue-400 bg-blue-500/10" : "text-purple-400 bg-purple-500/10")}>{type === "iv" ? "Independent" : "Dependent"}</span></td><td className="py-2.5 px-2"><input type="text" value={parsed[type] || ""} onChange={e => { const v = { ...parsed, [type]: e.target.value }; setContent(JSON.stringify(v)) }} placeholder={type === "iv" ? "What you change" : "What you measure"} className="w-full px-2 py-1.5 bg-zinc-800 border border-zinc-700 rounded text-xs text-zinc-200 placeholder-zinc-600 focus:ring-2 focus:ring-blue-500 outline-none" /></td><td className="py-2.5 px-2"><input type="text" value={parsed[type + "_how"] || ""} onChange={e => { const v = { ...parsed, [type + "_how"]: e.target.value }; setContent(JSON.stringify(v)) }} placeholder="Instrument/method" className="w-full px-2 py-1.5 bg-zinc-800 border border-zinc-700 rounded text-xs text-zinc-200 placeholder-zinc-600 focus:ring-2 focus:ring-blue-500 outline-none" /></td></tr>) })}
                      {["cv1", "cv2", "cv3"].map((cv, i) => { let parsed = {}; try { parsed = JSON.parse(content || "{}") } catch {}; return (<tr key={cv} className="border-b border-zinc-800"><td className="py-2.5 px-2"><span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">Ctrl {i + 1}</span></td><td className="py-2.5 px-2"><input type="text" value={parsed[cv] || ""} onChange={e => { const v = { ...parsed, [cv]: e.target.value }; setContent(JSON.stringify(v)) }} placeholder="e.g. Temperature" className="w-full px-2 py-1.5 bg-zinc-800 border border-zinc-700 rounded text-xs text-zinc-200 placeholder-zinc-600 focus:ring-2 focus:ring-blue-500 outline-none" /></td><td className="py-2.5 px-2"><input type="text" value={parsed[cv + "_how"] || ""} onChange={e => { const v = { ...parsed, [cv + "_how"]: e.target.value }; setContent(JSON.stringify(v)) }} placeholder="How to keep constant" className="w-full px-2 py-1.5 bg-zinc-800 border border-zinc-700 rounded text-xs text-zinc-200 placeholder-zinc-600 focus:ring-2 focus:ring-blue-500 outline-none" /></td></tr>) })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <>
                <textarea
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder="Write your content here following the template above..."
                  className="w-full flex-1 min-h-[300px] p-4 bg-zinc-900/50 border border-zinc-700 rounded-xl resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-zinc-200 text-sm leading-relaxed placeholder-zinc-600" />
                <div className="flex items-center gap-3 mt-1.5 px-1">
                  <span className="text-[10px] text-zinc-500">{wordCount} words</span>
                  {wordCount < 50 && content.trim() && <span className="text-[10px] text-amber-500">Too short for review</span>}
                  {wordCount >= 200 && <span className="text-[10px] text-emerald-500">Nice length!</span>}
                </div>
              </>
              )}
            </div>
          </div>

          {/* Bottom bar */}
          <div className="px-5 py-3 border-t border-zinc-800 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-between shrink-0">
            <button onClick={goPrev} disabled={currentIndex === 0} className="px-3 py-1.5 border border-zinc-700 rounded-lg text-xs text-zinc-400 hover:border-zinc-500 hover:text-zinc-300 disabled:opacity-20 cursor-pointer transition-all">←Prev</button>
            <div className="flex items-center gap-3">
              <span className="text-[10px] text-zinc-600">{currentIndex + 1}/{SECTIONS.length}</span>
              <button onClick={handleAIReview} disabled={reviewing || locked} className="px-4 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-medium hover:bg-purple-500 disabled:opacity-30 cursor-pointer btn-3d">✅{reviewing ? "Reviewing..." : hasPassed ? "Re-Review" : "AI Review"}</button>
              <div className="relative">
                <button onClick={handleNext} disabled={currentIndex === SECTIONS.length - 1} className={"px-4 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer " + (hasPassed ? "bg-blue-600 text-white hover:bg-blue-500 btn-3d" : "btn-ghost")} style={currentIndex === SECTIONS.length - 1 ? { opacity: 0.15 } : {}}>Next ←</button>
                {nextPopup && (<div className="absolute bottom-full right-0 mb-2 px-3 py-2 bg-orange-500/20 border border-orange-500/30 text-orange-300 text-xs rounded-lg whitespace-nowrap">🔒 Pass AI Review (5/7) to continue</div>)}
              </div>
            </div>
          </div>
        </div>
      </div>
    {showPDF && <PDFPreview onClose={() => setShowPDF(false)} />}
    </Layout>
  )
}

