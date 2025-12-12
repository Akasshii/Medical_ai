import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { MainLayout } from '@/components/layout/MainLayout'
import { DashboardPage } from '@/pages/Dashboard'
import { PatientsPage } from '@/pages/Patients'
import { PatientDetailNewPage } from '@/pages/PatientDetailNew'
import { AnalysisPage } from '@/pages/Analysis'
import { ReportsSystemPage } from '@/pages/ReportsSystem'
import { ReportsPatientsPage } from '@/pages/ReportsPatients'
import { ProfilePage } from '@/pages/Profile'
import { SettingsPage } from '@/pages/Settings'
import { LoginPage } from '@/pages/Login'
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
      { path: ROUTES.REPORTS_SYSTEM, element: <ReportsSystemPage /> },
      { path: ROUTES.REPORTS_PATIENTS, element: <ReportsPatientsPage /> },
      { path: ROUTES.PROFILE, element: <ProfilePage /> },
      { path: ROUTES.SETTINGS, element: <SettingsPage /> },
    ],
  },
  {
    path: ROUTES.LOGIN,
    element: <LoginPage />,
  },
  {
    path: '*',
    element: <Navigate to={ROUTES.DASHBOARD} replace />,
  },
])

