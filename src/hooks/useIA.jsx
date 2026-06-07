import { createContext, useContext, useEffect, useState, useCallback } from "react"
import { supabase } from "../lib/supabase"
import { useAuth } from "./useAuth.jsx"

const IAContext = createContext(null)

const EMPTY_SECTIONS = {
  "1.1": "", "1.2": [], "1.3": "", "1.4": "", "1.5": "", "1.6": "",
  "2.1": [], "2.2": "", "2.3": "", "2.4": "",
  "3.1": "", "3.2": "", "3.3": "",
  "4.1": "", "4.2": [], "4.3": [],
  "bibliography": [],
}

export function IAProvider({ children }) {
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [topicHistory, setTopicHistory] = useState([])
  const [versionHistory, setVersionHistory] = useState({})

  const loadProject = useCallback(async () => {
    if (!user) { setProject(null); setLoading(false); return }
    setLoading(true)
    setError(null)
    try {
      const { data, error: err } = await supabase.from("ia_projects").select("*").eq("user_id", user.id).maybeSingle()
      if (err && err.code !== "PGRST116") { setError(err.message); setLoading(false); return }
      if (!data) {
        const { data: created, error: createErr } = await supabase.from("ia_projects").insert({ user_id: user.id, title: "", research_question: "", current_stage: 0, current_step: 0, sections: EMPTY_SECTIONS }).select().single()
        if (createErr) { setError(createErr.message) } else if (created) { setProject(created) }
      } else {
        setProject(data)
        try { setTopicHistory(JSON.parse(data.sections._topicHistory || "[]")) } catch { setTopicHistory([]) }
        try { setVersionHistory(JSON.parse(data.sections._versionHistory || "{}")) } catch { setVersionHistory({}) }
      }
    } catch (e) { setError(e.message) }
    setLoading(false)
  }, [user])

  useEffect(() => { loadProject() }, [loadProject])

    async function saveSection(sectionKey, value) {
    if (!project) return
    // Save version history (max 5 versions per section)
    const prevValue = project.sections[sectionKey]
    if (prevValue && prevValue !== value && value && (typeof value === "string" ? value.trim().length > 10 : true)) {
      const sectionVersions = (versionHistory[sectionKey] || []).slice()
      sectionVersions.unshift({ value: prevValue, time: new Date().toISOString() })
      if (sectionVersions.length > 5) sectionVersions.pop()
      const newHistory = { ...versionHistory, [sectionKey]: sectionVersions }
      setVersionHistory(newHistory)
      const updated = { ...project.sections, [sectionKey]: value, _versionHistory: JSON.stringify(newHistory) }
      setProject({ ...project, sections: updated })
      await supabase.from("ia_projects").update({ sections: updated, updated_at: new Date() }).eq("id", project.id)
    } else {
      const updated = { ...project.sections, [sectionKey]: value }
      setProject({ ...project, sections: updated })
      await supabase.from("ia_projects").update({ sections: updated, updated_at: new Date() }).eq("id", project.id)
    }
  }

  async function updateProgress(stage, step) {
    if (!project) return
    setProject({ ...project, current_stage: stage, current_step: step })
    await supabase.from("ia_projects").update({ current_stage: stage, current_step: step, updated_at: new Date() }).eq("id", project.id)
  }

  async function setTopic(title, researchQuestion) {
    if (!project) return
    const history = [...topicHistory]
    if (project.title) {
      history.push({ title: project.title, rq: project.research_question, date: new Date().toISOString() })
      if (history.length > 20) history.shift()
    }
    setTopicHistory(history)
    const updated = { ...project.sections, _topicHistory: JSON.stringify(history) }
    setProject({ ...project, title, research_question: researchQuestion, sections: updated })
    await supabase.from("ia_projects").update({ title, research_question: researchQuestion, sections: updated, updated_at: new Date() }).eq("id", project.id)
  }

  async function changeTopic() {
    if (!project) return
    const history = [...topicHistory]
    if (project.title) {
      history.push({ title: project.title, rq: project.research_question, date: new Date().toISOString() })
      if (history.length > 20) history.shift()
    }
    setTopicHistory(history)
    const updated = { ...EMPTY_SECTIONS, _topicHistory: JSON.stringify(history) }
    setProject({ ...project, title: "", research_question: "", current_stage: 0, current_step: 0, sections: updated })
    await supabase.from("ia_projects").update({ title: "", research_question: "", current_stage: 0, current_step: 0, sections: updated, updated_at: new Date() }).eq("id", project.id)
  }

  async function deleteProject() {
    if (!project) return
    await supabase.from("ia_projects").delete().eq("id", project.id)
    setProject(null)
    setTopicHistory([])
  }

  return (
    <IAContext.Provider value={{ project, loading, error, topicHistory, versionHistory, saveSection, updateProgress, setTopic, changeTopic, deleteProject, loadProject }}>
      {children}
    </IAContext.Provider>
  )
}

export function useIA() {
  const ctx = useContext(IAContext)
  if (!ctx) throw new Error("useIA must be used within IAProvider")
  return ctx
}
