import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Jobs from './pages/Jobs';
import JobDetail from './pages/JobDetail';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import CandidateDashboard from './pages/CandidateDashboard';
import ResumeBuilder from './pages/ResumeBuilder';
import CompanyDashboard from './pages/CompanyDashboard';
import AdminDashboard from './pages/AdminDashboard';
import MyProfile from './pages/MyProfile';
import {
  FavoriteJobsPage,
  MyAccountPage,
  MyApplicationsPage,
} from './pages/AccountPages';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MainLayout>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/vagas" element={<Jobs />} />
            <Route path="/vagas/:id" element={<JobDetail />} />
            <Route path="/entrar" element={<LoginPage />} />
            <Route path="/login" element={<Navigate to="/entrar" replace />} />
            <Route path="/cadastro" element={<RegisterPage />} />
            <Route path="/recuperar-senha" element={<ForgotPasswordPage />} />

            {/* Authenticated Common Routes */}
            <Route
              path="/meu-perfil"
              element={
                <ProtectedRoute>
                  <MyProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/minha-conta"
              element={
                <ProtectedRoute>
                  <MyAccountPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/vagas-favoritas"
              element={
                <ProtectedRoute>
                  <FavoriteJobsPage />
                </ProtectedRoute>
              }
            />

            {/* Candidate Routes */}
            <Route
              path="/painel"
              element={
                <ProtectedRoute allowedRoles={['candidate']}>
                  <CandidateDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/meu-curriculo"
              element={
                <ProtectedRoute allowedRoles={['candidate']}>
                  <ResumeBuilder />
                </ProtectedRoute>
              }
            />
            <Route
              path="/minhas-candidaturas"
              element={
                <ProtectedRoute allowedRoles={['candidate']}>
                  <MyApplicationsPage />
                </ProtectedRoute>
              }
            />

            {/* Company Routes */}
            <Route
              path="/empresa"
              element={
                <ProtectedRoute allowedRoles={['company']}>
                  <CompanyDashboard />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </MainLayout>
      </AuthProvider>
    </BrowserRouter>
  );
}
