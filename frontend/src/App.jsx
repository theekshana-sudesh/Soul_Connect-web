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
import CounsellorDashboard from './pages/CounsellorDashboard';
import AdminModerationPage from './pages/AdminModerationPage';
import ComingSoonPage from './pages/ComingSoonPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CrisisProvider>
          <Routes>
            <Route path="/" element={<LandingAuthPage />} />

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
                  <ComingSoonPage
                    title="Book a Campus Counsellor"
                    phaseNote="This feature is scheduled for Phase 3 (counsellor cards, free time slots, encrypted notes, and My Appointments)."
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="/community"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ComingSoonPage
                    title="Moderated Peer Support Community"
                    phaseNote="This feature is scheduled for Phase 4 (anonymous aliases, moderated posts, support reactions, and reporting)."
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="/resources"
              element={
                <ProtectedRoute allowedRoles={['student', 'counsellor', 'moderator', 'admin']}>
                  <ComingSoonPage
                    title="Self-Help Resource Library"
                    phaseNote="This feature is scheduled for Phase 5 (searchable articles, breathing exercises, Sri Lankan helplines, and favourites)."
                  />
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
