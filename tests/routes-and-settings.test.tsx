import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '../App';
import { Settings } from '../pages/Settings';

const mockUseAuth = vi.fn();
const mockUseStore = vi.fn();

vi.mock('../context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => mockUseAuth(),
}));

vi.mock('../context/StoreContext', () => ({
  StoreProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useStore: () => mockUseStore(),
}));

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderWithRouter = (initialPath: string, allowedRoles?: Array<'admin' | 'global_viewer' | 'campus_leader'>) =>
    render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<div>Página Login</div>} />
          <Route path="/" element={<div>Página Dashboard</div>} />
          <Route
            path="/admin-area"
            element={
              <ProtectedRoute allowedRoles={allowedRoles}>
                <div>Área Restrita Admin</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

  it('redireciona usuário não autenticado para /login', () => {
    mockUseAuth.mockReturnValue({ user: null, role: null, loading: false });

    renderWithRouter('/admin-area', ['admin']);

    expect(screen.getByText('Página Login')).toBeInTheDocument();
    expect(screen.queryByText('Área Restrita Admin')).not.toBeInTheDocument();
  });

  it.each([
    'campus_leader' as const,
    'global_viewer' as const,
  ])('redireciona usuário autenticado com role=%s para / ao tentar acessar rota de admin', (role) => {
    mockUseAuth.mockReturnValue({
      user: { id: 'u1', email: 'user@ina.org' },
      role,
      loading: false,
      signOut: vi.fn(),
    });

    renderWithRouter('/admin-area', ['admin']);

    expect(screen.getByText('Página Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Área Restrita Admin')).not.toBeInTheDocument();
  });

  it('exibe tela de aguardando liberação com botão SAIR quando usuário autenticado ainda não tem cargo (role=null)', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'u-new', email: 'novo@ina.org' },
      role: null,
      loading: false,
      signOut: vi.fn(),
    });

    renderWithRouter('/admin-area', ['admin']);

    expect(screen.getByText(/Aguardando liberação de acesso/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /SAIR/i })).toBeInTheDocument();
    expect(screen.queryByText('Área Restrita Admin')).not.toBeInTheDocument();
  });

  it('permite acesso para usuário com role=admin em rota restrita', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'admin-1', email: 'admin@ina.org' },
      role: 'admin',
      loading: false,
    });

    renderWithRouter('/admin-area', ['admin']);

    expect(screen.getByText('Área Restrita Admin')).toBeInTheDocument();
  });
});

describe('Settings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { id: 'admin-1', email: 'admin@ina.org' },
      role: 'admin',
      loading: false,
      signOut: vi.fn(),
    });
    mockUseStore.mockReturnValue({
      preachers: [],
      addPreacher: vi.fn(),
      deletePreacher: vi.fn(),
      volunteerAreas: [],
      addVolunteerArea: vi.fn(),
      deleteVolunteerArea: vi.fn(),
      reports: [],
      campuses: [],
    });
  });

  it('exibe exportação CSV e não exibe botão de importação stub nem input file', () => {
    const { container } = render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /EXPORTAR CSV/i })).toBeInTheDocument();
    expect(screen.queryByText(/IMPORTAR/i)).not.toBeInTheDocument();
    expect(container.querySelector('input[type="file"]')).toBeNull();
  });
});
