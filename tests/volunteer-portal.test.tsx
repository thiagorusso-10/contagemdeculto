import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '../App';
import { VolunteerPortal } from '../pages/VolunteerPortal';
import { ReportForm } from '../pages/ReportForm';

const mockUseAuth = vi.fn();
const mockUseStore = vi.fn();
const mockUseTheme = vi.fn();
const mockRpc = vi.fn();

vi.mock('../context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => mockUseAuth(),
}));

vi.mock('../context/StoreContext', () => ({
  StoreProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useStore: () => mockUseStore(),
}));

vi.mock('../context/ThemeContext', () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useTheme: () => mockUseTheme(),
}));

vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc: (...args: any[]) => mockRpc(...args),
  },
}));

describe('ProtectedRoute — isolamento do volunteer_coordinator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redireciona volunteer_coordinator de / para /volunteers e bloqueia campus_leader em /volunteers', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'coord-1', email: 'midia@ina.org' },
      role: 'volunteer_coordinator',
      loading: false,
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute allowedRoles={['admin', 'global_viewer', 'campus_leader']}>
                <div>Dashboard Geral</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteers"
            element={
              <ProtectedRoute allowedRoles={['volunteer_coordinator']}>
                <div>Portal Voluntários</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Portal Voluntários')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard Geral')).not.toBeInTheDocument();

    unmount();

    mockUseAuth.mockReturnValue({
      user: { id: 'leader-1', email: 'lider@ina.org' },
      role: 'campus_leader',
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/volunteers']}>
        <Routes>
          <Route path="/" element={<div>Dashboard Geral</div>} />
          <Route
            path="/volunteers"
            element={
              <ProtectedRoute allowedRoles={['volunteer_coordinator']}>
                <div>Portal Voluntários</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Dashboard Geral')).toBeInTheDocument();
    expect(screen.queryByText('Portal Voluntários')).not.toBeInTheDocument();
  });
});

describe('VolunteerPortal — lançamento exclusivo da própria área', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseTheme.mockReturnValue({ theme: 'dark', toggleTheme: vi.fn() });
    mockUseAuth.mockReturnValue({
      user: { id: 'coord-1', email: 'midia@ina.org' },
      role: 'volunteer_coordinator',
      signOut: vi.fn(),
    });
  });

  it('carrega campus/área da RPC, permite digitar e envia upsert_my_volunteer_submission', async () => {
    mockRpc.mockImplementation((fnName: string) => {
      if (fnName === 'get_my_volunteer_portal_data') {
        return Promise.resolve({
          data: {
            campus_id: 'c1',
            campus_name: 'INA Centro',
            area_id: 'area-midia',
            area_name: 'Mídia',
            submissions: [],
          },
          error: null,
        });
      }
      if (fnName === 'upsert_my_volunteer_submission') {
        return Promise.resolve({
          data: { ok: true, synced_to_report: true, count: 8 },
          error: null,
        });
      }
      return Promise.resolve({ data: null, error: null });
    });

    render(
      <MemoryRouter>
        <VolunteerPortal />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Mídia')).toBeInTheDocument();
    });

    expect(screen.getAllByText('INA Centro').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /MANHÃ/i }));

    const counterInput = screen.getByLabelText('Voluntários — Mídia') as HTMLInputElement;
    fireEvent.change(counterInput, { target: { value: '8' } });

    fireEvent.click(screen.getByRole('button', { name: /SALVAR CONTAGEM/i }));

    await waitFor(() => {
      expect(mockRpc).toHaveBeenCalledWith(
        'upsert_my_volunteer_submission',
        expect.objectContaining({
          p_service_time: '09:30',
          p_count: 8,
        })
      );
    });
  });

  it('permite clicar em Editar (carrega valor e muda botão para ATUALIZAR CONTAGEM) e Excluir com confirmação inline', async () => {
    window.scrollTo = vi.fn();
    mockRpc.mockImplementation((fnName: string) => {
      if (fnName === 'get_my_volunteer_portal_data') {
        return Promise.resolve({
          data: {
            campus_id: 'c1',
            campus_name: 'INA Centro',
            area_id: 'area-midia',
            area_name: 'Mídia',
            submissions: [
              {
                date: '2026-12-13',
                service_time: '18:30',
                count: 10,
                updated_at: '2026-12-13T20:00:00Z',
                synced_to_report: true,
              },
            ],
          },
          error: null,
        });
      }
      if (fnName === 'delete_my_volunteer_submission') {
        return Promise.resolve({
          data: { ok: true, synced_to_report: true },
          error: null,
        });
      }
      return Promise.resolve({ data: null, error: null });
    });

    render(
      <MemoryRouter>
        <VolunteerPortal />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Editar lançamento de 13/12')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Editar lançamento de 13/12'));
    expect((screen.getByLabelText('Voluntários — Mídia') as HTMLInputElement).value).toBe('10');
    expect(screen.getByRole('button', { name: /ATUALIZAR CONTAGEM/i })).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Excluir lançamento de 13/12'));
    expect(screen.getByText(/Excluir este lançamento\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sim, excluir/i }));

    await waitFor(() => {
      expect(mockRpc).toHaveBeenCalledWith('delete_my_volunteer_submission', {
        p_date: '2026-12-13',
        p_service_time: '18:30',
      });
    });
  });
});

describe('ReportForm — pré-preenchimento automático das áreas enviadas pelas equipes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      role: 'admin',
      assignedCampusId: null,
    });
    mockUseStore.mockReturnValue({
      campuses: [{ id: 'c1', name: 'INA Centro', color: 'bg-neo-yellow' }],
      preachers: [{ id: 'p1', name: 'Pr. Davi' }],
      volunteerAreas: [
        { id: 'a-audio', name: 'Áudio' },
        { id: 'a-midia', name: 'Mídia' },
      ],
      volunteerSubmissions: [
        {
          id: 'sub-1',
          campusId: 'c1',
          date: '2026-12-20',
          serviceTime: '18:30',
          areaId: 'a-audio',
          count: 9,
          updatedAt: '2026-12-20T18:00:00Z',
        },
        {
          id: 'sub-2',
          campusId: 'c1',
          date: '2026-12-20',
          serviceTime: '18:30',
          areaId: 'a-midia',
          count: 4,
          updatedAt: '2026-12-20T18:05:00Z',
        },
      ],
      reports: [],
      addReport: vi.fn(),
      updateReport: vi.fn(),
      deleteReport: vi.fn(),
      addPreacher: vi.fn(),
    });
  });

  it('pré-preenche o total de voluntários e mostra o resumo Recebido das equipes', () => {
    render(
      <MemoryRouter initialEntries={['/report/new?campusId=c1&date=2026-12-20']}>
        <Routes>
          <Route path="/report/new" element={<ReportForm />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Recebido das equipes:/i)).toBeInTheDocument();
    expect(screen.getByText(/Áudio \(9\), Mídia \(4\)/i)).toBeInTheDocument();
    // Total de voluntários = 9 + 4 = 13 (aparece no card Voluntários e no Público Total)
    expect(screen.getAllByText('13').length).toBeGreaterThanOrEqual(2);
  });
});
