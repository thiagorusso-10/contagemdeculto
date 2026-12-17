import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { Dashboard } from './pages/Dashboard';
import { CampusDetails } from './pages/CampusDetails';
import { ReportForm } from './pages/ReportForm';
import { Settings } from './pages/Settings';
import { Login } from './pages/Login';
import { History } from './pages/History';
import { TeamManagement } from './pages/TeamManagement';
import { VolunteerPortal } from './pages/VolunteerPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { UserRole } from './types';

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { user, role, loading, signOut } = useAuth();

  if (loading) return <div className="dark:text-white p-4">Carregando...</div>;
  if (!user) return <Navigate to="/login" replace />;

  if (!role) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-primary-bg dark:bg-slate-900">
        <div className="w-full max-w-md rounded-3xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 p-7 text-center shadow-xl space-y-4">
          <h1 className="text-xl font-extrabold text-text-main dark:text-white">
            Aguardando liberação de acesso
          </h1>
          <p className="text-sm text-text-muted dark:text-slate-300 leading-relaxed">
            Sua conta (<strong className="text-text-main dark:text-white">{user.email}</strong>) ainda não possui um perfil atribuído. Peça ao administrador para configurar seu cargo em <strong>Gerenciar Equipe</strong>.
          </p>
          <button
            type="button"
            onClick={() => signOut()}
            className="w-full py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm uppercase tracking-wider transition-colors"
          >
            SAIR
          </button>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    if (role === 'volunteer_coordinator') {
      return <Navigate to="/volunteers" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <StoreProvider>
              <div className="font-sans antialiased text-text-main dark:text-gray-100 bg-primary-bg dark:bg-slate-900 min-h-screen transition-colors duration-300">
                <Routes>
                  <Route path="/login" element={<Login />} />

                  <Route path="/" element={
                    <ProtectedRoute allowedRoles={['admin', 'global_viewer', 'campus_leader']}>
                      <Dashboard />
                    </ProtectedRoute>
                  } />
                  <Route path="/history" element={
                    <ProtectedRoute allowedRoles={['admin', 'global_viewer', 'campus_leader']}>
                      <History />
                    </ProtectedRoute>
                  } />
                  <Route path="/campus/:id" element={
                    <ProtectedRoute allowedRoles={['admin', 'global_viewer', 'campus_leader']}>
                      <CampusDetails />
                    </ProtectedRoute>
                  } />
                  <Route path="/volunteers" element={
                    <ProtectedRoute allowedRoles={['volunteer_coordinator']}>
                      <VolunteerPortal />
                    </ProtectedRoute>
                  } />
                  <Route path="/report/new" element={
                    <ProtectedRoute allowedRoles={['admin', 'campus_leader']}>
                      <ReportForm />
                    </ProtectedRoute>
                  } />
                  <Route path="/report/edit/:id" element={
                    <ProtectedRoute allowedRoles={['admin', 'campus_leader']}>
                      <ReportForm />
                    </ProtectedRoute>
                  } />
                  <Route path="/settings" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <Settings />
                    </ProtectedRoute>
                  } />
                  <Route path="/team" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <TeamManagement />
                    </ProtectedRoute>
                  } />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
              </StoreProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </HashRouter>
    </ErrorBoundary>
  );
}

export default App;
