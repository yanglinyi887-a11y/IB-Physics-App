import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "./hooks/useAuth.jsx"
import { IAProvider } from "./hooks/useIA.jsx"
import ErrorBoundary from "./components/ErrorBoundary.jsx"
import ProtectedRoute from "./components/ProtectedRoute.jsx"
import Auth from "./pages/Auth.jsx"
import Home from "./pages/Home.jsx"
import TopicWizard from "./pages/TopicWizard.jsx"
import Workspace from "./pages/Workspace.jsx"
import Trash from "./pages/Trash.jsx"
import Onboarding from "./pages/Onboarding.jsx"
import Dashboard from "./pages/Dashboard.jsx"
import Settings from "./pages/Settings.jsx"

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <IAProvider>
          <ErrorBoundary>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="/wizard" element={<ProtectedRoute><TopicWizard /></ProtectedRoute>} />
            <Route path="/workspace" element={<ProtectedRoute><Workspace /></ProtectedRoute>} />
            <Route path="/trash" element={<ProtectedRoute><Trash /></ProtectedRoute>} />`n            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
          </ErrorBoundary>
        </IAProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

