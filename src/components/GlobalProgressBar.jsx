import { useIA } from "../hooks/useIA.jsx"

const TOTAL_SECTIONS = 16

export default function GlobalProgressBar() {
  const { project } = useIA()
  
  const completed = project?.sections
    ? Object.entries(project.sections).filter(([k, v]) => 
        !k.startsWith("_") && v && (typeof v === "string" ? v.trim().length > 20 : true)
      ).length
    : 0
  
  const pct = Math.round((completed / TOTAL_SECTIONS) * 100)

  if (pct === 0) return null

  return (
    <div className="h-0.5 bg-zinc-900">
      <div 
        className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-700 ease-out"
        style={{ width: pct + "%" }}
      />
    </div>
  )
}
