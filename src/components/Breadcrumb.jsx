import { useNavigate, useLocation } from "react-router-dom"

const BREADCRUMB_MAP = {
  "/dashboard": [{ label: "Dashboard", path: "/dashboard" }],
  "/home": [{ label: "Home", path: "/home" }],
  "/wizard": [{ label: "Home", path: "/home" }, { label: "Topic Wizard", path: "/wizard" }],
  "/workspace": [{ label: "Home", path: "/home" }, { label: "Workspace", path: "/workspace" }],
  "/settings": [{ label: "Settings", path: "/settings" }],
  "/trash": [{ label: "Trash", path: "/trash" }],
  "/onboarding": [{ label: "Onboarding", path: "/onboarding" }],
}

export default function Breadcrumb() {
  const navigate = useNavigate()
  const location = useLocation()
  
  // Find matching route
  const path = location.pathname
  let crumbs = BREADCRUMB_MAP[path]
  if (!crumbs) {
    // Try prefix match
    for (const [key, val] of Object.entries(BREADCRUMB_MAP)) {
      if (path.startsWith(key) && key !== "/") {
        crumbs = val
        break
      }
    }
  }
  if (!crumbs) crumbs = [{ label: path.replace("/", "") || "Home", path }]

  return (
    <nav className="flex items-center gap-1.5 px-4 py-2 text-[11px] text-zinc-500 select-none">
      {crumbs.map((crumb, i) => (
        <span key={crumb.path} className="flex items-center gap-1.5">
          {i > 0 && <span className="text-zinc-700">/</span>}
          {i === crumbs.length - 1 ? (
            <span className="text-zinc-300 font-medium">{crumb.label}</span>
          ) : (
            <button onClick={() => navigate(crumb.path)} className="hover:text-zinc-300 transition-colors cursor-pointer">
              {crumb.label}
            </button>
          )}
        </span>
      ))}
    </nav>
  )
}
