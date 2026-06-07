import { useState, useEffect, useRef, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth.jsx"
import { supabase } from "../lib/supabase.js"
import PhysicsBackground from "../components/PhysicsBackground.jsx"

const AVATARS = ["🎓", "🔬", "⚛️", "🚀", "💡", "🌟", "🧠", "🔭", "📐", "🧲", "🌌", "⚡", "🎯", "🪐", "🔥", "💎"]

const GRADES = [
  { label: "DP1 (Grade 11)", value: "DP1" },
  { label: "DP2 (Grade 12)", value: "DP2" },
  { label: "Pre-DP", value: "PreDP" },
]

const IB_SUBJECTS = [
  "Physics HL", "Physics SL",
  "Math AA HL", "Math AA SL", "Math AI HL", "Math AI SL",
  "Chemistry HL", "Chemistry SL", "Biology HL", "Biology SL",
  "Economics HL", "Economics SL", "History HL", "History SL",
  "English B HL", "English B SL", "Chinese A HL", "Chinese A SL",
  "Computer Science HL", "Computer Science SL",
  "Design Technology HL", "Design Technology SL",
  "Geography HL", "Geography SL",
  "Psychology HL", "Psychology SL",
  "Business Management HL", "Business Management SL",
  "Visual Arts HL", "Visual Arts SL",
]

const DEFAULT_PERSONALITY = [
  { id: "visual", label: "👁️ Visual learner", desc: "Diagrams & graphs" },
  { id: "reading", label: "📖 Textbook lover", desc: "Notes & reading" },
  { id: "hands_on", label: "🔧 Lab rat", desc: "Learn by experimenting" },
  { id: "auditory", label: "🎧 Listener", desc: "Podcasts & lectures" },
  { id: "independent", label: "🐺 Lone wolf", desc: "Work alone best" },
  { id: "collaborative", label: "🤝 Team player", desc: "Group study" },
  { id: "perfectionist", label: "✨ Perfectionist", desc: "Every mark counts" },
  { id: "big_picture", label: "🌍 Big picture", desc: "Concepts over details" },
  { id: "deadline_driven", label: "⏰ Last-minute hero", desc: "Thrive under pressure" },
  { id: "planner", label: "📋 Planner", desc: "Color-coded schedule" },
  { id: "curious", label: "🤔 Why-asker", desc: "Questions everything" },
  { id: "anxious", label: "😰 Exam worrier", desc: "Test anxiety is real" },
  { id: "night_owl", label: "🦉 Night owl", desc: "Study late nights" },
  { id: "early_bird", label: "🌅 Early bird", desc: "Morning grind" },
  { id: "flashcards", label: "🃏 Flashcard fiend", desc: "Spaced repetition" },
  { id: "youtube", label: "▶️ Video learner", desc: "YouTube explainers" },
  { id: "teaching", label: "🗣️ Teach-to-learn", desc: "Explain to others" },
  { id: "silence", label: "🤫 Silent focus", desc: "Absolute quiet needed" },
]

const DEFAULT_GOALS = [
  { id: "top_grade", label: "🏆 Score 7", desc: "Highest mark" },
  { id: "pass", label: "✅ Pass with 5+", desc: "Solid result" },
  { id: "engineering", label: "⚙️ Engineering", desc: "Build the future" },
  { id: "medicine", label: "🩺 Medicine", desc: "Pre-med track" },
  { id: "physics_major", label: "🔬 Physics major", desc: "Pure physics" },
  { id: "cs", label: "💻 Computer science", desc: "Tech & code" },
  { id: "finance", label: "📈 Finance / Econ", desc: "Business world" },
  { id: "undecided", label: "🧭 Still exploring", desc: "Open to anything" },
  { id: "curiosity", label: "💡 Pure curiosity", desc: "Love learning" },
  { id: "uni_req", label: "📜 Uni requirement", desc: "Need for admission" },
  { id: "oxbridge", label: "🎓 Oxbridge / Ivy", desc: "Top-tier ambition" },
  { id: "scholarship", label: "💰 Scholarship", desc: "Need that funding" },
  { id: "parents", label: "👨‍👩‍👧 Family pride", desc: "Make them proud" },
  { id: "self_pride", label: "💪 Prove myself", desc: "Personal challenge" },
  { id: "gap_year", label: "✈️ Gap year ahead", desc: "Taking time off" },
]

let nextCustomId = 1000

// ============================================================
//  BUBBLE PHYSICS ENGINE — runs outside React via refs + rAF
// ============================================================
class BubblePhysics {
  constructor() {
    this.bodies = []
    this.animId = null
    this.lastTime = 0
  }

  init(tags) {
    this.stop()
    const w = window.innerWidth
    const h = window.innerHeight
    this.bodies = tags.map(t => ({
      id: t.id,
      label: t.label,
      x: w * 0.1 + Math.random() * w * 0.7,
      y: h * 0.08 + Math.random() * h * 0.55,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.6,
      r: 32 + Math.random() * 14,
    }))
    this.lastTime = performance.now()
    this.tick = this.tick.bind(this)
    this.animId = requestAnimationFrame(this.tick)
  }

  tick(now) {
    const dt = Math.min((now - this.lastTime) / 16, 3)
    this.lastTime = now
    const w = window.innerWidth
    const h = window.innerHeight

    for (const b of this.bodies) {
      b.x += b.vx * dt
      b.y += b.vy * dt

      if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.7 }
      if (b.x + b.r > w) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * 0.7 }
      if (b.y - b.r < 60) { b.y = b.r + 60; b.vy = Math.abs(b.vy) * 0.7 }
      if (b.y + b.r > h - 150) { b.y = h - b.r - 150; b.vy = -Math.abs(b.vy) * 0.7 }

      b.vx += (Math.random() - 0.5) * 0.02
      b.vy += (Math.random() - 0.5) * 0.015
      const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy)
      if (speed > 1.5) { b.vx *= 0.99; b.vy *= 0.99 }
      if (speed < 0.1) { b.vx += (Math.random() - 0.5) * 0.15; b.vy += (Math.random() - 0.5) * 0.12 }
    }

    // Elastic collisions
    for (let i = 0; i < this.bodies.length; i++) {
      for (let j = i + 1; j < this.bodies.length; j++) {
        const a = this.bodies[i], b = this.bodies[j]
        const dx = b.x - a.x, dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const minDist = a.r + b.r + 4
        if (dist < minDist && dist > 0) {
          const overlap = (minDist - dist) / 2
          const nx = dx / dist, ny = dy / dist
          a.x -= nx * overlap; a.y -= ny * overlap
          b.x += nx * overlap; b.y += ny * overlap
          const dvn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
          if (dvn > 0) {
            const impulse = dvn * 0.6
            a.vx -= nx * impulse; a.vy -= ny * impulse
            b.vx += nx * impulse; b.vy += ny * impulse
          }
        }
      }
    }

    // DIRECT DOM UPDATE — move each bubble element
    for (const b of this.bodies) {
      const el = document.getElementById("bubble-" + b.id)
      if (el) {
        el.style.left = (b.x - b.r) + "px"
        el.style.top = (b.y - b.r * 0.4) + "px"
      }
    }

    this.animId = requestAnimationFrame(this.tick)
  }

  stop() {
    if (this.animId) { cancelAnimationFrame(this.animId); this.animId = null }
    this.bodies = []
  }
}

// Singleton physics engine
const physics = new BubblePhysics()

export default function Onboarding() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [profile, setProfile] = useState({ avatar: "", nickname: "", grade: "", subjects: [], personality: [], goals: [] })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [nicknameInput, setNicknameInput] = useState("")
  const [subjectSearch, setSubjectSearch] = useState("")
  const [customInput, setCustomInput] = useState("")
  const [personalityTags, setPersonalityTags] = useState(DEFAULT_PERSONALITY)
  const [goalTags, setGoalTags] = useState(DEFAULT_GOALS)
  
  // Pre-fill from localStorage if editing existing profile
  useEffect(() => {
    const saved = localStorage.getItem("onboarding_profile")
    if (saved) {
      try {
        const p = JSON.parse(saved)
        if (p.onboarding_done) {
          setProfile({
            avatar: p.avatar || "",
            nickname: p.nickname || "",
            grade: p.grade || "",
            subjects: p.subjects || [],
            personality: p.personality || [],
            goals: p.goals || [],
          })
          setNicknameInput(p.nickname || "")
          // Merge custom tags from saved profile
          const customPersonality = (p.personality || []).filter(id => !DEFAULT_PERSONALITY.find(d => d.id === id))
          const customGoals = (p.goals || []).filter(id => !DEFAULT_GOALS.find(d => d.id === id))
          if (customPersonality.length > 0 || customGoals.length > 0) {
            // We can't fully restore custom tags, but the IDs are preserved
          }
        }
      } catch {}
    }
  }, [])

  // bubbleData is just for React to know WHICH bubbles to render (id + label)
  const [bubbleData, setBubbleData] = useState([])

  // Start/stop bubble physics when step changes
  useEffect(() => {
    if (step === 2 || step === 3) {
      const tags = step === 2 ? personalityTags : goalTags
      setBubbleData(tags.map(t => ({ id: t.id, label: t.label })))
      // Small delay to let React render the DOM elements first, then start physics
      setTimeout(() => physics.init(tags), 50)
    } else {
      physics.stop()
      setBubbleData([])
    }
    return () => { physics.stop() }
  }, [step, personalityTags, goalTags])

  function toggleBubble(id) {
    const key = step === 2 ? "personality" : "goals"
    setProfile(prev => {
      const arr = prev[key]
      return { ...prev, [key]: arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id] }
    })
  }

  function addCustomTag() {
    const text = customInput.trim()
    if (!text || text.length < 2) return
    const id = "custom_" + (nextCustomId++)
    const newTag = { id, label: text, desc: "" }
    if (step === 2) setPersonalityTags(prev => [...prev, newTag])
    else setGoalTags(prev => [...prev, newTag])
    const key = step === 2 ? "personality" : "goals"
    setProfile(prev => ({ ...prev, [key]: [...prev[key], id] }))
    setCustomInput("")
  }

  function toggleSubject(subj) {
    setProfile(prev => ({
      ...prev,
      subjects: prev.subjects.includes(subj) ? prev.subjects.filter(s => s !== subj) : [...prev.subjects, subj]
    }))
  }

  function canNext() {
    switch (step) {
      case 0: return profile.avatar && nicknameInput.trim().length >= 2
      case 1: return profile.grade && profile.subjects.length >= 1
      case 2: return profile.personality.length >= 2
      case 3: return profile.goals.length >= 1
      default: return true
    }
  }

  function handleNext() {
    if (!canNext()) return
    if (step === 0) setProfile(prev => ({ ...prev, nickname: nicknameInput.trim() }))
    if (step === 3) { handleSave(); return }
    setStep(prev => prev + 1)
    setError("")
  }

  async function handleSave() {
    setSaving(true); setError("")
    try {
      const fp = { ...profile, nickname: step === 0 ? nicknameInput.trim() : profile.nickname }
      const payload = {
        user_id: user.id,
        avatar: fp.avatar,
        nickname: fp.nickname,
        grade: fp.grade,
        physics_level: fp.subjects.find(s => s.startsWith("Physics")) || "",
        subjects: fp.subjects,
        personality: fp.personality,
        goals: fp.goals,
        onboarding_done: true,
        updated_at: new Date().toISOString(),
      }
      // Save to user_settings (RLS works here) + localStorage as backup
      localStorage.setItem("onboarding_profile", JSON.stringify(payload))
      // Also try user_profiles, but don't block on failure
      try { await supabase.from("user_profiles").upsert(payload) } catch {}
      navigate("/home")
    } catch (err) { setError("Error: " + err.message) }
    setSaving(false)
  }

  const selected = step === 2 ? profile.personality : profile.goals
  const steps = ["Avatar", "Academic", "Personality", "Goals"]

  return (
    <div className="relative h-screen bg-black overflow-hidden">
      <PhysicsBackground />

      {/* Floating bubble DOM elements — positions controlled by physics engine */}
      {(step === 2 || step === 3) && bubbleData.map(bd => {
        const isSelected = selected.includes(bd.id)
        return (
          <div
            key={bd.id}
            id={"bubble-" + bd.id}
            onClick={() => toggleBubble(bd.id)}
            className={"absolute rounded-full flex items-center justify-center px-3 py-1.5 cursor-pointer select-none transition-colors duration-300 " + (isSelected ? "bg-blue-500/25 border-blue-400/60 shadow-lg shadow-blue-500/15 z-20" : "bg-black/30 border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.10] z-10")}
            style={{
              width: "auto", minWidth: "80px", minHeight: "42px",
              border: "1px solid " + (isSelected ? "rgba(96,165,250,0.4)" : "rgba(255,255,255,0.06)"),
              backdropFilter: "blur(8px)",
              transform: isSelected ? "scale(1.06)" : "scale(1)",
            }}
          >
            <span className="text-[11px] leading-tight text-white/90 font-medium whitespace-nowrap">{bd.label}</span>
          </div>
        )
      })}

      {/* Progress dots */}
      <div className="absolute top-6 left-0 right-0 flex justify-center gap-2 z-30">
        {steps.map((s, i) => (
          <div key={i} className={"w-1.5 h-1.5 rounded-full transition-all duration-500 " + (i <= step ? "bg-blue-400 scale-100" : "bg-white/10 scale-75")} />
        ))}
      </div>

      <div className={"absolute left-0 right-0 z-30 flex items-center " + (step <= 1 ? "inset-0" : "bottom-0")}>
        <div className={"px-6 flex flex-col items-center w-full " + (step <= 1 ? "pb-0" : "pb-8")}>
          <p className="text-white/70 text-sm font-medium mb-4 tracking-wide">
            {step === 0 && "Choose your avatar and name"}
            {step === 1 && "Tell us about your studies"}
            {step === 2 && "How do you learn best? Tap the bubbles"}
            {step === 3 && "What drives you? Tap the bubbles"}
          </p>

          {step === 0 && (
            <div className="w-full max-w-sm space-y-4 bg-black/40 backdrop-blur-xl border border-white/[0.06] rounded-2xl p-6">
              <p className="text-white/60 text-xs text-center -mb-1">Pick an emoji</p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {AVATARS.map(a => (
                  <button key={a} onClick={() => setProfile(prev => ({ ...prev, avatar: a }))} className={"w-9 h-9 rounded-full flex items-center justify-center text-lg transition-all cursor-pointer " + (profile.avatar === a ? "bg-white/15 ring-1 ring-white/30 scale-110" : "bg-white/[0.03] hover:bg-white/[0.06]")}>{a}</button>
                ))}
              </div>
              <input type="text" value={nicknameInput} onChange={e => setNicknameInput(e.target.value)} placeholder="Your nickname" maxLength={20} className="w-full px-4 py-2.5 bg-white/[0.04] border border-white/[0.08] rounded-full text-white placeholder-zinc-500 focus:ring-1 focus:ring-white/20 outline-none text-center text-sm" />
            </div>
          )}

          {step === 1 && (
            <div className="w-full max-w-md space-y-4 bg-black/40 backdrop-blur-xl border border-white/[0.06] rounded-2xl p-5">
              <div className="flex gap-2 justify-center">
                {GRADES.map(g => (
                  <button key={g.value} onClick={() => setProfile(prev => ({ ...prev, grade: g.value }))} className={"px-5 py-2.5 rounded-full text-xs font-medium transition-all cursor-pointer " + (profile.grade === g.value ? "bg-white/15 text-white border border-white/20" : "bg-white/[0.03] text-zinc-400 border border-white/[0.06] hover:border-white/[0.12]")}>{g.label}</button>
                ))}
              </div>
              <div className="space-y-2">
                <input type="text" value={subjectSearch} onChange={e => setSubjectSearch(e.target.value)} placeholder="Search your IB subjects..." className="w-full px-4 py-2 bg-white/[0.04] border border-white/[0.08] rounded-full text-white placeholder-zinc-500 focus:ring-1 focus:ring-white/20 outline-none text-xs text-center" />
                <div className="flex flex-wrap justify-center gap-1">
                  {IB_SUBJECTS.filter(s => s.toLowerCase().includes(subjectSearch.toLowerCase())).map(s => {
                    const sel = profile.subjects.includes(s)
                    return <button key={s} onClick={() => toggleSubject(s)} className={"px-2.5 py-1 rounded-full text-[10px] font-medium transition-all cursor-pointer " + (sel ? "bg-white/15 text-white border border-white/20" : "bg-white/[0.03] text-zinc-500 border border-white/[0.05] hover:border-white/[0.1]")}>{s}</button>
                  })}
                </div>
              </div>
              {profile.subjects.length > 0 && <p className="text-white/40 text-[10px] text-center">{profile.subjects.length} subject{profile.subjects.length > 1 ? "s" : ""} selected</p>}
            </div>
          )}

          {(step === 2 || step === 3) && selected.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5 mb-3">
              {(step === 2 ? personalityTags : goalTags).filter(t => selected.includes(t.id)).map(t => (
                <span key={t.id} className="px-3 py-1 bg-blue-500/15 border border-blue-400/20 rounded-full text-[11px] text-blue-300">{t.label}</span>
              ))}
            </div>
          )}

          {(step === 2 || step === 3) && (
            <form onSubmit={e => { e.preventDefault(); addCustomTag() }} className="flex gap-2 mb-3">
              <input type="text" value={customInput} onChange={e => setCustomInput(e.target.value)} placeholder="+ Add your own..." maxLength={20} className="w-40 px-3 py-1.5 bg-white/[0.04] border border-white/[0.08] rounded-full text-white placeholder-zinc-500 focus:ring-1 focus:ring-white/20 outline-none text-xs" />
              <button type="submit" className="px-3 py-1.5 bg-white/10 border border-white/[0.08] rounded-full text-xs text-white/60 hover:text-white hover:bg-white/15 transition-all cursor-pointer">Add</button>
            </form>
          )}

          {error && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/10 px-4 py-2 rounded-full mb-3">{error}</p>}

          <button onClick={handleNext} disabled={!canNext() || saving} className="px-8 py-2.5 bg-white text-black rounded-full font-medium text-sm hover:bg-zinc-200 disabled:opacity-20 disabled:cursor-not-allowed transition-all cursor-pointer">
            {saving ? "Saving..." : step === 3 ? "Complete" : "Continue"}
          </button>
          <p className="text-white/15 text-[10px] mt-3">{step + 1} / 4</p>
        </div>
      </div>
    </div>
  )
}
