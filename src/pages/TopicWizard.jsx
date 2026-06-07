import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useIA } from "../hooks/useIA.jsx"
import { generateTopics, getUserAISettings } from "../lib/ai.js"
import Layout from "../components/Layout"

const INTEREST_AREAS = [
  { id: "mechanics", label: "Mechanics", sub: "Forces, motion, energy, momentum, fluids", emoji: "\u2699\uFE0F" },
  { id: "thermal", label: "Thermal Physics", sub: "Heat, temperature, gas laws, phase changes", emoji: "\uD83D\uDD25" },
  { id: "electromagnetism", label: "Electromagnetism", sub: "Circuits, fields, induction", emoji: "\u26A1" },
  { id: "waves", label: "Waves & Optics", sub: "Light, sound, interference, refraction", emoji: "\uD83C\uDF0A" },
]

const DIFFICULTY_LEVELS = [
  { id: "basic", label: "Foundation", desc: "Verify a known formula (Ohm's Law, Hooke's Law). Linear. Safe, high-scoring.", tag: "Stable + Easy" },
  { id: "advanced", label: "Advanced", desc: "Non-linear, requires linearization (e.g. pendulum). Shows data skills.", tag: "Shows Analysis" },
  { id: "expert", label: "Expert", desc: "No ready formula. Model it yourself. High risk, high reward.", tag: "Deep + Risky" },
]

const STATIC_TOPICS = {
  basic: {
    mechanics: [{ title: "Hooke's Law: Force vs. Extension", iv: "Force F (0-10 N)", dv: "Extension x (m)", cv: "Spring constant, temperature", formula: "F = kx", linearization: "Plot F vs x, slope = k", equipment: "Spring, masses, ruler, stand" },{ title: "Ohm's Law: I vs V", iv: "Voltage V (0-6 V)", dv: "Current I (A)", cv: "Resistance, temperature", formula: "V = IR", linearization: "Plot V vs I, slope = R", equipment: "Power supply, resistor, ammeter, voltmeter" },{ title: "Density: Mass vs. Volume", iv: "Volume V (ml)", dv: "Mass m (g)", cv: "Temperature, purity", formula: "m = \u03C1V", linearization: "Plot m vs V, slope = \u03C1", equipment: "Cylinder, balance, water" }],
    thermal: [{ title: "Heating Curve: Temp vs. Time", iv: "Time t (s)", dv: "Temp T (\u00B0C)", cv: "Power, mass, insulation", formula: "\u0394T = (P/mc)t", linearization: "Plot \u0394T vs t", equipment: "Heater, thermometer, beaker" }],
    electromagnetism: [{ title: "Resistance vs. Wire Length", iv: "Length L (m)", dv: "Resistance R (\u03A9)", cv: "Material, gauge, temp", formula: "R = \u03C1L/A", linearization: "Plot R vs L", equipment: "Nichrome wire, ohmmeter" }],
    waves: [{ title: "Lens: Image vs. Object Distance", iv: "Object dist u (cm)", dv: "Image dist v (cm)", cv: "Focal length, lighting", formula: "1/f = 1/u + 1/v", linearization: "Plot 1/v vs 1/u", equipment: "Lens, screen, object, ruler" }],
  },
  advanced: {
    mechanics: [{ title: "Pendulum Period vs. Length", iv: "Length L (0.2-1.2 m)", dv: "Period T (s)", cv: "Mass, release angle", formula: "T = 2\u03C0\u221A(L/g)", linearization: "Plot T\u00B2 vs L", equipment: "String, bob, clamp, stopwatch" },{ title: "Spring Oscillation: T vs. Mass", iv: "Mass m (0.05-0.50 kg)", dv: "Period T (s)", cv: "Spring k, amplitude", formula: "T = 2\u03C0\u221A(m/k)", linearization: "Plot T\u00B2 vs m", equipment: "Spring, masses, stand, stopwatch" }],
    thermal: [{ title: "Newton's Cooling Law", iv: "Time t (s)", dv: "\u0394T (K)", cv: "Ambient temp, container", formula: "\u0394T = \u0394T\u2080e^(-kt)", linearization: "Plot ln(\u0394T) vs t", equipment: "Thermometer, hot water, beaker" },{ title: "Boyle's Law: P vs V", iv: "Volume V (ml)", dv: "Pressure P (kPa)", cv: "Temperature, gas amount", formula: "PV = constant", linearization: "Plot P vs 1/V", equipment: "Syringe, pressure sensor" }],
    electromagnetism: [{ title: "Magnetic Field vs. Distance", iv: "Distance r (cm)", dv: "B field (mT)", cv: "Current, orientation", formula: "B = \u03BC\u2080I/(2\u03C0r)", linearization: "Plot B vs 1/r", equipment: "Wire, power supply, Hall probe" },{ title: "Capacitor Discharge", iv: "Time t (s)", dv: "Voltage V (V)", cv: "C, R values", formula: "V = V\u2080e^(-t/RC)", linearization: "Plot ln V vs t", equipment: "Capacitor, resistor, voltmeter" }],
    waves: [{ title: "Snell's Law: Refraction", iv: "Incidence \u03B8\u1D62 (\u00B0)", dv: "Refraction \u03B8\u1D63 (\u00B0)", cv: "Medium, wavelength", formula: "n\u2081sin\u03B8\u1D62 = n\u2082sin\u03B8\u1D63", linearization: "Plot sin\u03B8\u1D63 vs sin\u03B8\u1D62", equipment: "Block, ray box, protractor" },{ title: "Speed of Sound: Resonance", iv: "Tube length L (m)", dv: "Frequency f (Hz)", cv: "Fork, temperature", formula: "f = v/(4L)", linearization: "Plot f vs 1/L", equipment: "Resonance tube, tuning forks" }],
  },
  expert: {
    mechanics: [{ title: "Drag Force vs. Velocity", iv: "Mass m (g)", dv: "Terminal v (m/s)", cv: "Shape, drop height", formula: "F_drag \u221D v\u00B2", linearization: "Plot v\u00B2 vs m (model)", equipment: "Cones, stopwatch, balance" },{ title: "COR vs. Temperature", iv: "Ball temp T (\u00B0C)", dv: "Rebound ratio e", cv: "Drop height, surface", formula: "e = \u221A(h\u1D63/h\u1D62)", linearization: "Model energy loss vs T", equipment: "Balls, thermometer, ruler" }],
    thermal: [{ title: "Cooling vs. Surface Area", iv: "Area A (cm\u00B2)", dv: "Cooling k (s\u207B\u00B9)", cv: "Volume, initial temp", formula: "k \u221D A (model)", linearization: "Plot k vs A", equipment: "Containers, thermometer" }],
    electromagnetism: [{ title: "EMF vs. Magnet Speed", iv: "Velocity v (m/s)", dv: "Induced EMF (mV)", cv: "Coil turns, magnet", formula: "EMF \u221D v", linearization: "Plot EMF vs v", equipment: "Coil, magnet, oscilloscope" }],
    waves: [{ title: "Frequency vs. String Tension", iv: "Tension T (N)", dv: "Frequency f (Hz)", cv: "Length, linear density", formula: "f = (1/2L)\u221A(T/\u03BC)", linearization: "Plot f\u00B2 vs T", equipment: "Sonometer, weights, freq meter" },{ title: "Double-Slit vs. Wavelength", iv: "Wavelength \u03BB (nm)", dv: "Fringe \u0394y (mm)", cv: "Slit sep, distance", formula: "\u0394y = \u03BBD/d", linearization: "Plot \u0394y vs \u03BB", equipment: "Lasers, double slit, screen" }],
  },
}

export default function TopicWizard() {
  const navigate = useNavigate()
  const { setTopic, updateProgress, saveSection } = useIA()
  const [step, setStep] = useState(1)
  const [interest, setInterest] = useState(null)
  const [difficulty, setDifficulty] = useState(null)
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [customTitle, setCustomTitle] = useState("")
  const [topics, setTopics] = useState([])
  const [generating, setGenerating] = useState(false)
  const [showCustom, setShowCustom] = useState(false)
  const [aiReady, setAiReady] = useState(false)

  function handleInterest(area) { setInterest(area); setStep(2) }

  function handleDifficulty(level) {
    setDifficulty(level)
    setShowCustom(false)
    const area = interest || "mechanics"
    const all = STATIC_TOPICS[level] || STATIC_TOPICS.advanced
    setTopics((all[area] || all.mechanics || []).slice(0, 4))
    getUserAISettings().then(s => setAiReady(!!s))
    setStep(3)
  }

  async function handleAIGenerate() {
    setGenerating(true)
    const aiTopics = await generateTopics(interest, difficulty)
    if (aiTopics && aiTopics.length > 0) setTopics(aiTopics)
    setGenerating(false)
  }

  function handleSelectTopic(topic) { setSelectedTopic(topic); setStep(4) }

  function handleCustomConfirm() {
    if (!customTitle.trim()) return
    setSelectedTopic({ title: customTitle.trim(), iv: "Define below", dv: "Define below", cv: "Define below", formula: "Research required", linearization: "Determine in analysis", equipment: "List your equipment", isCustom: true })
    setStep(4)
  }

  async function handleConfirm() {
    if (selectedTopic) {
      const rq = selectedTopic.isCustom ? "Investigating " + selectedTopic.title : "Investigating " + selectedTopic.title
      await setTopic(selectedTopic.title, rq)
      await saveSection("1.2", JSON.stringify({ iv: selectedTopic.iv || "", dv: selectedTopic.dv || "", cv: selectedTopic.cv || "" }))
      await saveSection("1.4", selectedTopic.equipment || "")
      await updateProgress(1, 1)
      navigate("/workspace")
    }
  }

  return (
    <Layout currentStage={0} pageContext={{ title: "Topic Discovery - Step " + step, label: "Topic Discovery", content: "Interest: " + (interest || "none") + ". Difficulty: " + (difficulty || "none") + ". Step: " + step, researchQuestion: "", hint: "Help me pick a topic for my IA. Ask about feasibility, scoring potential, or how to refine variables." }}>
      <div className="max-w-3xl mx-auto p-8">
        <div className="mb-10">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold text-zinc-200 font-display">Topic Discovery</h2>
            <span className="text-sm text-zinc-500">Step {step} of 5</span>
          </div>
          <div className="flex gap-1.5">
            {[1,2,3,4,5].map(s => (<div key={s} className={"h-1.5 flex-1 rounded-full transition-colors " + (s < step ? "bg-blue-600" : s === step ? "bg-blue-400" : "bg-zinc-700")} />))}
          </div>
        </div>

        {step === 1 && (<><p className="text-lg text-zinc-400 mb-6">Which area of physics interests you?</p>
          <div className="space-y-3">{INTEREST_AREAS.map(a => (<button key={a.id} onClick={() => handleInterest(a.id)} className="w-full text-left p-4 bg-zinc-900/80 backdrop-blur-sm border-2 border-zinc-800 rounded-xl btn-3d hover:border-blue-400 hover:shadow-sm transition-all cursor-pointer"><div className="flex items-center gap-3"><span className="text-2xl">{a.emoji}</span><div><h3 className="font-semibold text-zinc-200">{a.label}</h3><p className="text-sm text-zinc-500">{a.sub}</p></div></div></button>))}</div></>)}

        {step === 2 && (<>
          <button onClick={() => setStep(1)} className="text-sm text-blue-600 hover:underline mb-4 inline-block cursor-pointer">Back</button>
          <p className="text-lg text-zinc-400 mb-2">What level?</p>
          <p className="text-sm text-amber-600 bg-amber-500/10 px-4 py-2 rounded-lg mb-6">Difficulty does NOT affect your grade. Only execution quality matters.</p>
          <div className="space-y-3">{DIFFICULTY_LEVELS.map(l => (<button key={l.id} onClick={() => handleDifficulty(l.id)} className="w-full text-left p-5 bg-zinc-900/80 backdrop-blur-sm border-2 border-zinc-800 rounded-xl btn-3d hover:border-blue-400 transition-all cursor-pointer"><div className="flex items-center justify-between mb-1"><h3 className="font-semibold text-zinc-200">{l.label}</h3><span className="text-xs font-medium text-blue-600 bg-blue-500/10 px-2 py-1 rounded-full">{l.tag}</span></div><p className="text-sm text-zinc-500">{l.desc}</p></button>))}</div>
        </>)}

        {step === 3 && (<>
          <button onClick={() => setStep(2)} className="text-sm text-blue-600 hover:underline mb-4 inline-block cursor-pointer">Back</button>
          <p className="text-lg text-zinc-400 mb-2">{INTEREST_AREAS.find(a => a.id === interest)?.label} - {DIFFICULTY_LEVELS.find(d => d.id === difficulty)?.label}</p>
          {aiReady && (<button onClick={handleAIGenerate} disabled={generating} className="mb-4 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer">{generating ? "Generating..." : "AI Generate More Topics"}</button>)}
          <div className="space-y-3">
            {topics.map((t, i) => (<button key={i} onClick={() => handleSelectTopic(t)} className="w-full text-left p-4 bg-zinc-900/80 backdrop-blur-sm border-2 border-zinc-800 rounded-xl btn-3d hover:border-blue-400 hover:shadow-sm transition-all cursor-pointer"><h3 className="font-semibold text-zinc-200 mb-2">{t.title}</h3><div className="grid grid-cols-2 gap-1 text-xs"><div><span className="text-zinc-500">IV:</span> <span className="text-zinc-400">{t.iv}</span></div><div><span className="text-zinc-500">DV:</span> <span className="text-zinc-400">{t.dv}</span></div></div></button>))}
            {!showCustom ? (<button onClick={() => setShowCustom(true)} className="w-full text-left p-4 bg-zinc-900/80 backdrop-blur-sm border-2 border-dashed border-zinc-700 rounded-xl btn-3d hover:border-blue-400 transition-all cursor-pointer text-center"><span className="text-zinc-500 text-sm">+ Write my own topic</span></button>) : (<div className="p-4 bg-zinc-900/80 backdrop-blur-sm border-2 border-blue-300 rounded-xl"><p className="text-sm text-zinc-400 mb-2 font-medium">My topic:</p><input type="text" value={customTitle} onChange={e => setCustomTitle(e.target.value)} placeholder='e.g. "Effect of..."' className="w-full px-3 py-2 border border-zinc-700 rounded-lg text-sm mb-3 focus:ring-2 focus:ring-blue-500 outline-none" /><div className="flex gap-2"><button onClick={handleCustomConfirm} disabled={!customTitle.trim()} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-40 cursor-pointer">Use This</button><button onClick={() => setShowCustom(false)} className="px-4 py-1.5 border border-zinc-800 rounded-lg text-sm text-zinc-500 cursor-pointer">Cancel</button></div></div>)}
          </div>
        </>)}

        {step === 4 && selectedTopic && (<>
          <button onClick={() => setStep(3)} className="text-sm text-blue-600 hover:underline mb-4 inline-block cursor-pointer">Back</button>
          <div className="bg-zinc-900/80 backdrop-blur-sm border-2 border-blue-200 rounded-xl p-6">
            <h3 className="text-xl font-bold text-zinc-200 font-display mb-4">{selectedTopic.title}</h3>
            <div className="space-y-3">
              <div><h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1">Variables</h4><div className="grid grid-cols-1 gap-1.5 text-sm bg-zinc-900/50 rounded-lg p-3"><div><span className="font-medium text-zinc-300">IV:</span> <span className="text-zinc-400">{selectedTopic.iv}</span></div><div><span className="font-medium text-zinc-300">DV:</span> <span className="text-zinc-400">{selectedTopic.dv}</span></div><div><span className="font-medium text-zinc-300">CV:</span> <span className="text-zinc-400">{selectedTopic.cv}</span></div></div></div>
              <div><h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1">Formula</h4><p className="text-sm bg-zinc-900/50 rounded-lg p-3 font-mono text-zinc-300">{selectedTopic.formula}</p></div>
              <div><h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1">Linearization</h4><p className="text-sm bg-zinc-900/50 rounded-lg p-3 font-mono text-zinc-300">{selectedTopic.linearization}</p></div>
              <div><h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1">Equipment</h4><p className="text-sm bg-zinc-900/50 rounded-lg p-3 text-zinc-300">{selectedTopic.equipment}</p></div>
            </div>
          </div>
          <button onClick={() => setStep(5)} className="mt-6 w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors cursor-pointer">Confirm</button>
        </>)}

        {step === 5 && (<div className="text-center py-12"><div className="text-5xl mb-4">{'\uD83C\uDFAF'}</div><h3 className="text-2xl font-bold text-zinc-200 font-display mb-2">Topic Confirmed!</h3><p className="text-zinc-500 mb-1">{selectedTopic?.title}</p><p className="text-sm text-zinc-500 mb-8">Ready to start writing.</p><div className="flex gap-3 justify-center"><button onClick={() => setStep(4)} className="px-6 py-2.5 border-2 border-zinc-800 rounded-xl text-zinc-400 hover:bg-zinc-800/50 cursor-pointer">Change</button><button onClick={handleConfirm} className="px-8 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 cursor-pointer">Start Writing</button></div></div>)}
      </div>
    </Layout>
  )
}
