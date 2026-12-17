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

type UserRole = 'admin' | 'global_viewer' | 'campus_leader';

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { user, role, loading } = useAuth();

  if (loading) return <div className="dark:text-white p-4">Carregando...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && (!role || !allowedRoles.includes(role))) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <HashRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <StoreProvider>
            <div className="font-sans antialiased text-text-main dark:text-gray-100 bg-primary-bg dark:bg-slate-900 min-h-screen transition-colors duration-300">
              <Routes>
                <Route path="/login" element={<Login />} />

                <Route path="/" element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } />
                <Route path="/history" element={
                  <ProtectedRoute>
                    <History />
                  </ProtectedRoute>
                } />
                <Route path="/campus/:id" element={
                  <ProtectedRoute>
                    <CampusDetails />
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
  );
}

export default App;
