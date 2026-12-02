import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import IntakeForm from './pages/IntakeForm'
import EventPicker from './pages/EventPicker'
import Inbox from './pages/Inbox'
import ApplicantHome from './pages/ApplicantHome'
import LoginPage from './pages/LoginPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import HubPage from './pages/HubPage'

function ProtectedRoute({ children }) {
  const { session, loading } = useAuth()
  if (loading) return null
  if (!session) return <Navigate to="/hub/login" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<IntakeForm />} />
      <Route path="/pick-events/:token" element={<EventPicker />} />
      <Route path="/inbox/:token" element={<Inbox />} />
      <Route path="/home/:token" element={<ApplicantHome />} />
      <Route path="/hub/login" element={<LoginPage />} />
      <Route path="/hub/reset-password" element={<ResetPasswordPage />} />
      <Route path="/hub" element={<ProtectedRoute><HubPage /></ProtectedRoute>} />
    </Routes>
  )
}
