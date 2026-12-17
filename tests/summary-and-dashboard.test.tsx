import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  buildWhatsAppSummary,
  getCampusSubmissionStatus,
  getDashboardOverview,
  getLatestServiceDate,
} from '../lib/summary';
import { Dashboard } from '../pages/Dashboard';
import { Campus, Report } from '../types';

const mockUseAuth = vi.fn();
const mockUseStore = vi.fn();
const mockUseTheme = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../context/StoreContext', () => ({
  useStore: () => mockUseStore(),
}));

vi.mock('../context/ThemeContext', () => ({
  useTheme: () => mockUseTheme(),
}));

const CAMPUSES: Campus[] = [
  { id: 'c1', name: 'INA Centro', color: 'bg-neo-yellow' },
  { id: 'c2', name: 'INA Campus Zona Sul', color: 'bg-neo-purple' },
  { id: 'c3', name: 'INA Campus Cambé', color: 'bg-neo-cyan' },
];

const REPORTS: Report[] = [
  {
    id: 'r1',
    campusId: 'c1',
    date: '2026-12-13',
    time: '09:30',
    preacherId: 'p1',
    attendance: { adults: 500, kids: 60, teens: 10, visitors: 20, volunteers: 40 },
    volunteerBreakdown: {},
    notes: '',
    createdAt: 1,
  },
  {
    id: 'r2',
    campusId: 'c1',
    date: '2026-12-13',
    time: '18:30',
    preacherId: 'p1',
    attendance: { adults: 400, kids: 50, teens: 0, visitors: 15, volunteers: 35 },
    volunteerBreakdown: {},
    notes: '',
    createdAt: 2,
  },
  {
    id: 'r3',
    campusId: 'c2',
    date: '2026-12-13',
    time: '18:30',
    preacherId: 'p1',
    attendance: { adults: 100, kids: 20, teens: 0, visitors: 5, volunteers: 15 },
    volunteerBreakdown: {},
    notes: '',
    createdAt: 3,
  },
];

describe('lib/summary', () => {
  it('identifica corretamente a data mais recente e os campus enviados vs pendentes', () => {
    const latest = getLatestServiceDate(REPORTS);
    expect(latest).toBe('2026-12-13');

    const status = getCampusSubmissionStatus(CAMPUSES, REPORTS, latest);
    expect(status.submitted.map(s => s.campus.name)).toEqual([
      'INA Centro',
      'INA Campus Zona Sul',
    ]);
    expect(status.pending.map(c => c.name)).toEqual(['INA Campus Cambé']);
  });

  it('gera resumo formatado para WhatsApp com INA KIDS somado, turnos e pendentes', () => {
    const text = buildWhatsAppSummary(CAMPUSES, REPORTS, '2026-12-13');

    expect(text).toContain('Data: 13/12/2026');
    expect(text).toContain('TOTAL GERAL: 1.270 pessoas');
    expect(text).toContain('Adultos: 1.000');
    expect(text).toContain('INA KIDS: 140'); // 60 + 10 + 50 + 20
    expect(text).toContain('Visitantes: 40');
    expect(text).toContain('Voluntários: 90');
    expect(text).toContain('INA Centro: 1.130 (Manhã: 630 | Noite: 500)');
    expect(text).toContain('INA Campus Zona Sul: 140');
    expect(text).toContain('Pendentes nesta data: INA Campus Cambé');
  });

  it('indica todos os campus lançados quando não há pendências', () => {
    const text = buildWhatsAppSummary(CAMPUSES.slice(0, 2), REPORTS, '2026-12-13');
    expect(text).toContain('Todos os 2 campus lançados.');
    expect(text).not.toContain('Pendentes nesta data');
  });

  it('calcula composição e variação percentual vs culto anterior em getDashboardOverview', () => {
    const previousReport: Report = {
      id: 'r0',
      campusId: 'c1',
      date: '2026-12-06',
      time: '18:30',
      preacherId: 'p1',
      attendance: { adults: 800, kids: 100, teens: 0, visitors: 50, volunteers: 50 },
      volunteerBreakdown: {},
      notes: '',
      createdAt: 0,
    };

    const overview = getDashboardOverview([...REPORTS, previousReport]);
    expect(overview.latestDateLabel).toBe('13/12');
    expect(overview.previousDateLabel).toBe('06/12');
    expect(overview.totalPeople).toBe(1270);
    expect(overview.previousTotal).toBe(1000);
    expect(overview.growthPercent).toBe(27);
    expect(overview.inaKids).toBe(140);
  });
});

describe('Dashboard — Copiar WhatsApp e Painel de Pendências', () => {
  const writeText = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    mockUseTheme.mockReturnValue({ theme: 'dark', toggleTheme: vi.fn() });
    mockUseStore.mockReturnValue({ campuses: CAMPUSES, reports: REPORTS });
  });

  it('como admin, exibe painel de pendências e copia o resumo do WhatsApp em 1 clique', async () => {
    mockUseAuth.mockReturnValue({
      role: 'admin',
      assignedCampusId: null,
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByText(/Pendências de 13\/12 \(2\/3 campus enviados\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /\+ INA Campus Cambé/i })).toBeInTheDocument();

    const copyBtn = screen.getByRole('button', { name: /COPIAR WHATSAPP/i });
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
    });
    expect(writeText.mock.calls[0][0]).toContain('TOTAL GERAL: 1.270 pessoas');
    expect(screen.getByRole('button', { name: /RESUMO COPIADO!/i })).toBeInTheDocument();
  });

  it('como global_viewer (Pastor Presidente), exibe COPIAR WHATSAPP sem exibir painel de pendências do admin', () => {
    mockUseAuth.mockReturnValue({
      role: 'global_viewer',
      assignedCampusId: null,
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /COPIAR WHATSAPP/i })).toBeInTheDocument();
    expect(screen.queryByText(/Pendências de/i)).not.toBeInTheDocument();
  });

  it('como campus_leader, não exibe painel de pendências nem COPIAR WHATSAPP', () => {
    mockUseAuth.mockReturnValue({
      role: 'campus_leader',
      assignedCampusId: 'c1',
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: /COPIAR WHATSAPP/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Pendências de/i)).not.toBeInTheDocument();
  });
});
