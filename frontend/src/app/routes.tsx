import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { MainLayout } from '@/components/layout/MainLayout'
import { DashboardPage } from '@/pages/Dashboard'
import { PatientsPage } from '@/pages/Patients'
import { PatientDetailNewPage } from '@/pages/PatientDetailNew'
import { AnalysisPage } from '@/pages/Analysis'
import { ProfilePage } from '@/pages/Profile'
import { SettingsPage } from '@/pages/Settings'
import { AnalyticsPage } from '@/pages/Analytics'
import { PathologyReferencePage } from '@/pages/PathologyReference'
import { LoginPage } from '@/pages/Login'
import { RegisterPage } from '@/pages/Register'
import { ForgotPasswordPage } from '@/pages/ForgotPassword'
import { ROUTES } from '@/utils/constants'
import { useAuthStore } from '@/store/authStore'

const ProtectedLayout = () => {
  const { isAuthenticated } = useAuthStore()

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  return (
    <MainLayout>
      <Outlet />
    </MainLayout>
  )
}

export const router = createBrowserRouter([
  {
    element: <ProtectedLayout />,
    children: [
      { path: ROUTES.DASHBOARD, element: <DashboardPage /> },
      { path: ROUTES.PATIENTS, element: <PatientsPage /> },
      { path: ROUTES.PATIENT_DETAIL, element: <PatientDetailNewPage /> },
      { path: ROUTES.ANALYSIS, element: <AnalysisPage /> },
      { path: ROUTES.ANALYTICS, element: <AnalyticsPage /> },
      { path: ROUTES.REFERENCE, element: <PathologyReferencePage /> },
      { path: ROUTES.PROFILE, element: <ProfilePage /> },
      { path: ROUTES.SETTINGS, element: <SettingsPage /> },
    ],
  },
  {
    path: ROUTES.LOGIN,
    element: <LoginPage />,
  },
  {
    path: ROUTES.REGISTER,
    element: <RegisterPage />,
  },
  {
    path: ROUTES.FORGOT_PASSWORD,
    element: <ForgotPasswordPage />,
  },
  {
    path: '*',
    element: <Navigate to={ROUTES.DASHBOARD} replace />,
  },
])

