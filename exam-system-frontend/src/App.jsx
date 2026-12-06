import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useAuthStore } from './store/auth'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const StudentLogin = lazy(() => import('./pages/student/StudentLogin'))
const StudentHome = lazy(() => import('./pages/student/StudentHome'))
const ExamPage = lazy(() => import('./pages/student/ExamPage'))
const ResultPage = lazy(() => import('./pages/student/ResultPage'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const StudentsPage = lazy(() => import('./pages/admin/StudentsPage'))
const QuestionsPage = lazy(() => import('./pages/admin/QuestionsPage'))
const ScoresPage = lazy(() => import('./pages/admin/ScoresPage'))
const UsersPage = lazy(() => import('./pages/admin/UsersPage'))
const AuditPage = lazy(() => import('./pages/admin/AuditPage'))

function RouteLoader() {
  return (
    <div className="route-loader">
      <span className="brand-symbol dark"><span /><span /><span /></span>
      <p>正在加载考试系统…</p>
    </div>
  )
}

function StudentRoute({ children }) {
  const token = useAuthStore((state) => state.token)
  const role = useAuthStore((state) => state.role)
  if (!token || role !== 'STUDENT') {
    return <Navigate to="/student/login" replace />
  }
  return children
}

function AdminRoute({ children }) {
  const token = useAuthStore((state) => state.token)
  const role = useAuthStore((state) => state.role)
  if (!token || !['ADMIN', 'SUPER_ADMIN'].includes(role)) {
    return <Navigate to="/admin/login" replace />
  }
  return children
}

function GlobalSessionListener() {
  const navigate = useNavigate()
  const clearSession = useAuthStore((state) => state.clearSession)

  useEffect(() => {
    const onUnauthorized = () => {
      const role = useAuthStore.getState().role
      clearSession()
      navigate(role === 'STUDENT' ? '/student/login' : '/admin/login', {
        replace: true,
      })
    }
    window.addEventListener('exam:unauthorized', onUnauthorized)
    return () => window.removeEventListener('exam:unauthorized', onUnauthorized)
  }, [clearSession, navigate])

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <GlobalSessionListener />
      <Suspense fallback={<RouteLoader />}>
        <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/student/login" element={<StudentLogin />} />
        <Route
          path="/student"
          element={
            <StudentRoute>
              <StudentHome />
            </StudentRoute>
          }
        />
        <Route
          path="/student/exam"
          element={
            <StudentRoute>
              <ExamPage />
            </StudentRoute>
          }
        />
        <Route
          path="/student/result"
          element={
            <StudentRoute>
              <ResultPage />
            </StudentRoute>
          }
        />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="questions" element={<QuestionsPage />} />
          <Route path="scores" element={<ScoresPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="audit" element={<AuditPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
