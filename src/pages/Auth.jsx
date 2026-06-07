import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth.jsx"
import { saveUserAISettings } from "../lib/ai.js"
import PhysicsBackground from "../components/PhysicsBackground"

export default function Auth() {
  const [mode, setMode] = useState("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const { signIn, signUp, resetPassword } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setBusy(true)
    try {
      if (mode === "login") {
        await signIn(email, password)
        if (apiKey.trim()) {
          await saveUserAISettings(apiKey.trim(), "https://api.deepseek.com/v1", "deepseek-chat")
        }
        // Check if onboarding already completed
        const hasProfile = localStorage.getItem("onboarding_profile")
        let onboarded = false
        if (hasProfile) { try { const p = JSON.parse(hasProfile); if (p.onboarding_done) onboarded = true } catch {} }
        navigate(onboarded ? "/home" : "/onboarding")
      } else if (mode === "register") {
        await signUp(email, password)
        if (apiKey.trim()) {
          await saveUserAISettings(apiKey.trim(), "https://api.deepseek.com/v1", "deepseek-chat")
        }
        setApiKey("")
        setMode("verify")
      } else if (mode === "forgot") {
        await resetPassword(email)
        setMode("reset-sent")
      }
    } catch (err) {
      if (err.message.includes("Email not confirmed")) {
        setError("Please confirm your email first. Check your inbox.")
      } else {
        setError(err.message)
      }
    }
    setBusy(false)
  }

  return (
    <div className="relative min-h-screen bg-black overflow-hidden flex items-center justify-center">
      <PhysicsBackground />
      <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "radial-gradient(circle, #3b82f6 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
      <div className="relative z-10 w-full max-w-[440px] px-6">
        <div className="text-center mb-10">
          <h1 className="text-[42px] font-bold tracking-tight text-white mb-3 font-[Array] select-none">Physics IA</h1>
          <p className="text-lg text-zinc-400 font-light leading-relaxed font-[Array] select-none">Your IB Physics Internal Assessment Coach<br />From topic discovery to final draft</p>
        </div>
        <div id="auth-card" className="bg-black/[0.04] backdrop-blur-xl border border-white/[0.06] rounded-2xl p-8 shadow-2xl">

          {mode === "verify" && (<div className="text-center py-4"><div className="text-4xl mb-4">{'\uD83D\uDCE7'}</div><h2 className="text-white text-lg font-semibold mb-2">Check your email</h2><p className="text-zinc-400 text-sm mb-2">We sent a confirmation link to</p><p className="text-white text-sm font-medium mb-4">{email}</p><p className="text-zinc-500 text-xs mb-6">Click the link to verify. You cannot log in until confirmed.</p><button onClick={() => setMode("login")} className="text-sm text-blue-400 hover:text-blue-300 transition-colors cursor-pointer">Back to log in</button></div>)}

          {mode === "reset-sent" && (<div className="text-center py-4"><div className="text-4xl mb-4">{'\uD83D\uDCE7'}</div><h2 className="text-white text-lg font-semibold mb-2">Reset link sent</h2><p className="text-zinc-400 text-sm mb-2">If an account exists for</p><p className="text-white text-sm font-medium mb-4">{email}</p><p className="text-zinc-500 text-xs mb-6">You will receive a password reset link shortly.</p><button onClick={() => setMode("login")} className="text-sm text-blue-400 hover:text-blue-300 transition-colors cursor-pointer">Back to log in</button></div>)}

          {(mode === "login" || mode === "register" || mode === "forgot") && (<>
            <div className="flex mb-6 bg-white/5 rounded-lg p-1">
              {["login", "register"].map(m => (<button key={m} onClick={() => { setMode(m); setError("") }} className={"flex-1 py-2 rounded-md text-sm font-medium transition-all cursor-pointer " + (mode === m ? "bg-white/15 text-white" : "text-zinc-400 hover:text-zinc-200")}>{m === "login" ? "Log In" : "Register"}</button>))}
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all" placeholder="you@example.com" />
              </div>
              {mode !== "forgot" && (<div><label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all" placeholder="At least 6 characters" /></div>)}

              {mode !== "forgot" && (<div className="pt-1"><label className="block text-xs font-medium text-zinc-500 mb-1.5 uppercase tracking-wider">API Key (optional)</label><input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-zinc-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm transition-all" placeholder="sk-... (OpenAI / DeepSeek / Qwen)" /><p className="text-xs text-zinc-500 mt-1">Powers your AI coach. Leave empty to use without AI.</p></div>)}

              {error && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/10 p-3 rounded-lg">{error}</p>}
              <button type="submit" disabled={busy} className="w-full py-3 bg-white text-black rounded-lg font-medium hover:bg-zinc-200 disabled:opacity-40 transition-all cursor-pointer text-sm tracking-wide">{busy ? "Loading..." : mode === "login" ? "Log In" : mode === "register" ? "Create Account" : "Send Reset Link"}</button>
            </form>
            <div className="text-center mt-5">
              {mode !== "forgot" ? (<button onClick={() => { setMode("forgot"); setError("") }} className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer">Forgot password?</button>) : (<button onClick={() => { setMode("login"); setError("") }} className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer">Back to log in</button>)}
            </div>
          </>)}
        </div>
        <p className="text-center text-xs text-zinc-600 mt-8 select-none">Built for IB Physics HL/SL students. <span className="text-zinc-500">AI-powered, criteria-aligned.</span></p>
      </div>
    </div>
  )
}
