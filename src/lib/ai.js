import { supabase } from "./supabase.js"


export async function autoSetupFromEnv() {
  const envKey = import.meta.env.VITE_AI_API_KEY;
  if (!envKey || !envKey.trim()) return false;
  const existing = await getUserAISettings();
  if (existing) return false; // already configured
  const baseUrl = import.meta.env.VITE_AI_BASE_URL || "https://api.deepseek.com/v1";
  const model = import.meta.env.VITE_AI_MODEL || "deepseek-chat";
  await saveUserAISettings(envKey.trim(), baseUrl, model);
  return true;
}

export async function getUserProfile() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from("user_profiles").select("*").eq("user_id", user.id).maybeSingle()
  return data
}

export async function getUserAISettings() {
  // Try localStorage first, then sessionStorage as fallback
  let localKey = null
  let localUrl = null
  let localModel = null
  try { localKey = localStorage.getItem("aisettings_apikey") } catch {}
  if (!localKey) try { localKey = sessionStorage.getItem("aisettings_apikey") } catch {}
  try { localUrl = localStorage.getItem("aisettings_baseurl") } catch {}
  if (!localUrl) try { localUrl = sessionStorage.getItem("aisettings_baseurl") } catch {}
  try { localModel = localStorage.getItem("aisettings_model") } catch {}
  if (!localModel) try { localModel = sessionStorage.getItem("aisettings_model") } catch {}
  
  if (localKey && localKey.length > 5) {
    const settings = {
      apiKey: localKey,
      baseUrl: localUrl || "https://api.deepseek.com/v1",
      model: localModel || "deepseek-chat",
    }
    // Sync to DB in background
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        supabase.from("user_settings").upsert({
          user_id: user.id,
          api_key: settings.apiKey,
          api_base_url: settings.baseUrl,
          api_model: settings.model,
          updated_at: new Date().toISOString(),
        }).catch(() => {})
      }
    } catch {}
    return settings
  }
  return null
}

export async function saveUserAISettings(apiKey, baseUrl, model) {
  // Always save to localStorage + sessionStorage
  try { localStorage.setItem("aisettings_apikey", apiKey) } catch {}
  try { localStorage.setItem("aisettings_baseurl", baseUrl || "https://api.deepseek.com/v1") } catch {}
  try { localStorage.setItem("aisettings_model", model || "deepseek-chat") } catch {}
  try { sessionStorage.setItem("aisettings_apikey", apiKey) } catch {}
  try { sessionStorage.setItem("aisettings_baseurl", baseUrl || "https://api.deepseek.com/v1") } catch {}
  try { sessionStorage.setItem("aisettings_model", model || "deepseek-chat") } catch {}
  // Also try DB
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from("user_settings").upsert({ user_id: user.id, api_key: apiKey, api_base_url: baseUrl || "https://api.deepseek.com/v1", api_model: model || "deepseek-chat", updated_at: new Date().toISOString() })
  } catch {}
}

export async function searchPapers(query, limit = 5) {
  try {
    const url = "https://api.semanticscholar.org/graph/v1/paper/search?query=" + encodeURIComponent(query) + "&limit=" + limit + "&fields=title,authors,year,abstract,url,citationCount"
    const res = await fetch(url)
    const data = await res.json()
    if (!data.data) return []
    return data.data.map(p => ({ title: p.title || "Untitled", authors: (p.authors || []).map(a => a.name).join(", "), year: p.year || "Unknown", abstract: p.abstract || "No abstract available", url: p.url || "", citations: p.citationCount || 0 }))
  } catch { return [] }
}

function buildSystemPrompt(context, projectSections, papers, profile) {
  const sectionsSummary = projectSections ? Object.entries(projectSections).filter(([k, v]) => !k.startsWith("_") && v && (typeof v === "string" ? v.trim().length > 0 : Array.isArray(v) && v.length > 0)).map(([k]) => k).join(", ") : ""

  let paperContext = ""
  if (papers && papers.length > 0) {
    paperContext = "\n\nRELEVANT PAPERS (cite these for evidence):\n"
    papers.forEach((p, i) => { paperContext += (i + 1) + ". " + p.title + " (" + p.year + ") - " + p.authors + "\n" })
  }

    let profileInfo = ""
  let toneGuide = ""
  if (profile) {
    profileInfo = "\n\nSTUDENT PROFILE:\n- Name: " + (profile.nickname || "Student") + "\n- Grade: " + (profile.grade || "N/A") + "\n- Physics: " + (profile.physics_level || "N/A") + "\n- Subjects: " + (profile.subjects || []).join(", ") + "\n- Learning style: " + (profile.personality || []).join(", ") + "\n- Goals: " + (profile.goals || []).join(", ") + "\n"
    const traits = profile.personality || []
    const goals = profile.goals || []
    if (traits.includes("perfectionist")) toneGuide += "The student is a perfectionist. Hold them to high standards but remind them progress > perfection. "
    if (traits.includes("anxious")) toneGuide += "The student has test anxiety. Be encouraging, break tasks into small steps. "
    if (traits.includes("visual")) toneGuide += "This visual learner benefits from diagram and graph suggestions. "
    if (traits.includes("hands_on")) toneGuide += "Relate concepts to hands-on lab work. "
    if (traits.includes("deadline_driven")) toneGuide += "Keep feedback concise and actionable. "
    if (goals.includes("top_grade")) toneGuide += "Aim for IB 7-level standards. "
    if (goals.includes("oxbridge")) toneGuide += "Challenge them intellectually. "
    if (toneGuide) toneGuide = "\n\nTONE GUIDE: " + toneGuide
  }
  return "You are a rigorous IB Physics IA examiner and coach." + toneGuide + " You evaluate student work against IB criteria and give precise, actionable feedback. You never write content for the student." + profileInfo + paperContext + "\n\nSTUDENT CONTEXT:\n- Page: " + (context.title || "Unknown") + "\n- Stage: " + (context.stage || "") + "\n- Section: " + (context.label || "") + "\n- Research question: " + (context.researchQuestion || "Not chosen") + "\n- Completed sections: " + (sectionsSummary || "None") + "\n- Current content:\n---\n" + (context.content || "(empty)") + "\n---\n\nIB CRITERIA REFERENCE:\n1. Exploration (6 pts): Focused RQ, clear variables with justification, controlled variables with physics rationale, specific safety, third-person passive procedure.\n2. Analysis (6 pts): Raw data with uncertainties, sample calculation with error propagation, graph with error bars and three-line method (best-fit, max-slope, min-slope), slope used to extract physical constant.\n3. Evaluation (6 pts): 3-4 specific weaknesses in table format (Weakness | Effect | Error type | Improvement), directional impact, Random vs Systematic classification, actionable named improvements.\n4. Communication (4 pts): Clear structure, correct terminology, consistent significant figures, labeled axes.\n\nRULES:\n- Never write content for the student. Guide and suggest only.\n- Never fabricate or modify data.\n- Never write conclusions or reflection for the student.\n- Be specific: name instruments, cite physics principles.\n- Output plain text only. No asterisks, no markdown, no bold. Use numbers for lists.\n- Keep 2-5 sentences per response.\n- Use standard evaluation table format for weaknesses."
}

function buildReviewPrompt(context, projectSections) {
  return "You are grading this IB Physics IA section. Output ONLY valid JSON, no other text.\n\nSection: " + (context.label || "") + "\nStage: " + (context.stage || "") + "\nResearch question: " + (context.researchQuestion || "") + "\nContent:\n---\n" + (context.content || "(empty)") + "\n---\n\nEvaluate against IB criteria. Score 0-7 (7 = ready for submission, 0 = empty/missing).\n\nReturn JSON:\n{\n  \"score\": number 0-7,\n  \"criteria\": \"which IB criterion this maps to\",\n  \"strengths\": \"what is good, be specific\",\n  \"gaps\": \"what is missing or weak\",\n  \"howToFix\": \"specific actionable steps the student should take, without writing the text for them\"\n}\n\nRules:\n- If content is empty or just template text: score = 0\n- If content exists but lacks physics rationale: score 1-3\n- If content is adequate but missing some criteria elements: score 4-5\n- If content is strong and criteria-aligned: score 6\n- Only score 7 if the section would impress an IB examiner\n- (howToFix) must guide the student on WHAT to do, not write it for them"
}

export async function reviewSection(context, projectSections) {
  const settings = await getUserAISettings()
  if (!settings) return { score: -1, criteria: 'No API key configured', strengths: '', weaknesses: '', suggestions: 'Go to Settings and add your OpenAI / DeepSeek / Qwen API key.' }
  try {
    const res = await fetch(settings.baseUrl + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + settings.apiKey },
      body: JSON.stringify({ model: settings.model, messages: [{ role: 'user', content: buildReviewPrompt(context, projectSections) }], temperature: 0.3 }),
    })
    if (!res.ok) {
      const errText = await res.text()
      return { score: -1, criteria: 'API Error ' + res.status, strengths: settings.model + ' @ ' + settings.baseUrl, weaknesses: '', suggestions: errText.substring(0, 200) }
    }
    const data = await res.json()
    const text = (data.choices?.[0]?.message?.content || '').trim()
    // Try multiple strategies to extract JSON
    let parsed = null
    // Strategy 1: text starts with { - try parsing directly
    if (text.startsWith('{')) {
      try { parsed = JSON.parse(text) } catch {}
    }
    // Strategy 2: find JSON between first { and last }
    if (!parsed) {
      const first = text.indexOf('{')
      const last = text.lastIndexOf('}')
      if (first >= 0 && last > first) {
        try { parsed = JSON.parse(text.substring(first, last + 1)) } catch {}
      }
    }
    // Strategy 3: remove markdown code fences
    if (!parsed) {
      const cleaned = text.replace(/```jsons*/gi, '').replace(/```s*/g, '').trim()
      if (cleaned.startsWith('{')) {
        try { parsed = JSON.parse(cleaned) } catch {}
      }
    }
    if (parsed) return parsed
    return { score: -1, criteria: 'AI format error', strengths: '', weaknesses: '', suggestions: 'AI returned unexpected response. Full text: ' + text.substring(0, 500) }
  } catch (e) { return { score: -1, criteria: 'Network error', strengths: '', weaknesses: '', suggestions: e.message || 'Unknown error' } }
}

export async function chatWithCoach(context, projectSections, messages, userMessage, papers) {
  const settings = await getUserAISettings()
  if (!settings) return null
  const profile = await getUserProfile()
  const allMessages = [{ role: "system", content: buildSystemPrompt(context, projectSections, papers, profile) }, ...messages.map(m => ({ role: m.role, content: m.content })), { role: "user", content: userMessage }]
  try {
    const res = await fetch(settings.baseUrl + "/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + settings.apiKey }, body: JSON.stringify({ model: settings.model, messages: allMessages, temperature: 0.7 }) })
    const data = await res.json()
    return data.choices?.[0]?.message?.content || "Sorry, I could not process that."
  } catch { return "AI request failed." }
}

export async function generateTopics(interest, difficulty) {
  const settings = await getUserAISettings()
  if (!settings) return null
  return callAI(settings, "IB Physics IA topics for " + interest + " at " + (difficulty || "advanced") + " level. 4 ideas as JSON array with title, iv, dv, cv, formula, linearization, equipment.", 0.8)
}

async function callAI(settings, prompt, temp) {
  try {
    const res = await fetch(settings.baseUrl + "/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + settings.apiKey }, body: JSON.stringify({ model: settings.model, messages: [{ role: "user", content: prompt }], temperature: temp }) })
    const data = await res.json()
    const text = data.choices?.[0]?.message?.content || ""
    const match = text.match(/\[[\s\S]*\]/)
    if (match) return JSON.parse(match[0])
    return null
  } catch { return null }
}
