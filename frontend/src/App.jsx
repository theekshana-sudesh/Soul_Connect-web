// Root application router combining AuthProvider, CrisisProvider, ProtectedRoutes, and global CrisisPanel.

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CrisisProvider } from './context/CrisisContext';
import CrisisPanel from './components/crisis/CrisisPanel';
import ProtectedRoute from './components/layout/ProtectedRoute';
import LandingAuthPage from './pages/LandingAuthPage';
import ConsentPage from './pages/ConsentPage';
import SettingsPrivacyPage from './pages/SettingsPrivacyPage';
import StudentDashboard from './pages/StudentDashboard';
import SelfAssessmentPage from './pages/SelfAssessmentPage';
import ResultsTrendsPage from './pages/ResultsTrendsPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import CommunityPage from './pages/CommunityPage';
import ResourceLibraryPage from './pages/ResourceLibraryPage';
import CounsellorDashboard from './pages/CounsellorDashboard';
import AdminModerationPage from './pages/AdminModerationPage';
import TeamPage from './pages/TeamPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CrisisProvider>
          <Routes>
            <Route path="/" element={<LandingAuthPage />} />
            <Route path="/team" element={<TeamPage />} />

            <Route
              path="/consent"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ConsentPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/assessment"
              element={
                <ProtectedRoute allowedRoles={['student']} requireConsent>
                  <SelfAssessmentPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/results"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ResultsTrendsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/appointments"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/community"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <CommunityPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/resources"
              element={
                <ProtectedRoute allowedRoles={['student', 'counsellor', 'moderator', 'admin']}>
                  <ResourceLibraryPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/counsellor"
              element={
                <ProtectedRoute allowedRoles={['counsellor']}>
                  <CounsellorDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['moderator', 'admin']}>
                  <AdminModerationPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/settings"
              element={
                <ProtectedRoute allowedRoles={['student', 'counsellor', 'moderator', 'admin']}>
                  <SettingsPrivacyPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          {/* Persistent Crisis Support Slide-Over Panel available on every route */}
          <CrisisPanel />
        </CrisisProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
