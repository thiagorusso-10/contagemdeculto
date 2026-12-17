import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { AnalyticsModal } from '../components/charts/AnalyticsModal';
import { CHUNK_RELOAD_STORAGE_KEY, tryAutoReloadOnChunkError } from '../lib/lazyWithRetry';
import { buildExecutiveAnalytics } from '../lib/analytics';
import { Campus, Report } from '../types';

const mockCampuses: Campus[] = [
  { id: 'campus-centro', name: 'INA Centro', color: 'yellow' },
  { id: 'campus-sul', name: 'INA Campus Zona Sul', color: 'purple' },
  { id: 'campus-cambe', name: 'INA Campus Cambé', color: 'green' },
];

const mockReports: Report[] = [
  {
    id: 'rep-1',
    campusId: 'campus-centro',
    date: '2026-12-06',
    time: '09:30',
    preacherId: 'pr-davi',
    attendance: {
      adults: 800,
      kids: 100,
      visitors: 20,
      teens: 0,
      volunteers: 80,
    },
    volunteerBreakdown: {},
    notes: '',
    createdAt: 1796558400000,
  },
  {
    id: 'rep-2',
    campusId: 'campus-centro',
    date: '2026-12-13',
    time: '09:30',
    preacherId: 'pr-davi',
    attendance: {
      adults: 600,
      kids: 70,
      visitors: 30,
      teens: 0,
      volunteers: 50,
    },
    volunteerBreakdown: {},
    notes: '',
    createdAt: 1797163200000,
  },
  {
    id: 'rep-2b',
    campusId: 'campus-centro',
    date: '2026-12-13',
    time: '19:00',
    preacherId: 'pr-davi',
    attendance: {
      adults: 400,
      kids: 40,
      visitors: 20,
      teens: 0,
      volunteers: 40,
    },
    volunteerBreakdown: {},
    notes: '',
    createdAt: 1797192000000,
  },
  {
    id: 'rep-3',
    campusId: 'campus-sul',
    date: '2026-12-13',
    time: '19:00',
    preacherId: 'pr-davi',
    attendance: {
      adults: 200,
      kids: 30,
      visitors: 10,
      teens: 0,
      volunteers: 20,
    },
    volunteerBreakdown: {},
    notes: '',
    createdAt: 1797192000000,
  },
];

vi.mock('../context/StoreContext', () => ({
  useStore: () => ({
    reports: mockReports,
    campuses: mockCampuses,
    preachers: [],
    volunteerAreas: [],
    loading: false,
  }),
}));

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe('tryAutoReloadOnChunkError', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
  });

  it('recarrega apenas uma vez dentro do cooldown de 15 segundos', () => {
    const reloadSpy = vi.fn();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);

    expect(tryAutoReloadOnChunkError(reloadSpy)).toBe(true);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY)).not.toBeNull();

    expect(tryAutoReloadOnChunkError(reloadSpy)).toBe(false);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });

  it('nao dispara reload quando o navegador esta offline', () => {
    const reloadSpy = vi.fn();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    expect(tryAutoReloadOnChunkError(reloadSpy)).toBe(false);
    expect(reloadSpy).not.toHaveBeenCalled();
  });
});

describe('ErrorBoundary', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('exibe tela amigavel de erro e recupera ao clicar em Tentar novamente', () => {
    const onReset = vi.fn();

    const FlakyChild: React.FC<{ shouldThrow: boolean }> = ({ shouldThrow }) => {
      if (shouldThrow) {
        throw new Error('Falha simulada de chunk');
      }
      return <div>Conteudo carregado com sucesso</div>;
    };

    const Wrapper: React.FC = () => {
      const [broken, setBroken] = useState(true);
      return (
        <ErrorBoundary
          onReset={() => {
            onReset();
            setBroken(false);
          }}
        >
          <FlakyChild shouldThrow={broken} />
        </ErrorBoundary>
      );
    };

    render(<Wrapper />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Ops! Algo não carregou como esperado.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Atualizar aplicativo/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/i }));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Conteudo carregado com sucesso')).toBeInTheDocument();
  });
});

describe('buildExecutiveAnalytics', () => {
  it('calcula media, recorde, composicao, manha vs noite e comparativo por campus com pendencias', () => {
    const result = buildExecutiveAnalytics({
      reports: mockReports,
      campuses: mockCampuses,
      period: '8',
    });

    expect(result.hasData).toBe(true);
    expect(result.activeDate).toBe('2026-12-13');
    // 13/12: centro manha (750) + centro noite (500) + sul noite (260) = 1510
    // 06/12: centro manha (1000)
    expect(result.summary.activeTotal).toBe(1510);
    expect(result.summary.previousTotal).toBe(1000);
    expect(result.summary.growthPercent).toBe(51);
    expect(result.summary.averageTotal).toBe(1255); // (1000 + 1510) / 2
    expect(result.summary.peakTotal).toBe(1510);
    expect(result.summary.peakDateLabel).toBe('13/12');
    expect(result.summary.adults).toBe(1200);
    expect(result.summary.inaKids).toBe(140);
    expect(result.summary.volunteers).toBe(110);
    expect(result.summary.visitors).toBe(60);

    // Manhã vs Noite em 13/12: manhã = 750, noite = 500 + 260 = 760
    expect(result.shiftSplit.hasBothShifts).toBe(true);
    expect(result.shiftSplit.morningTotal).toBe(750);
    expect(result.shiftSplit.nightTotal).toBe(760);

    // Comparativo por campus: Centro (1250), Sul (260), Cambé (pendente)
    expect(result.campusComparison).toHaveLength(3);
    expect(result.campusComparison[0].campus.id).toBe('campus-centro');
    expect(result.campusComparison[0].total).toBe(1250);
    expect(result.campusComparison[0].growthPercent).toBe(25);
    expect(result.campusComparison[2].campus.id).toBe('campus-cambe');
    expect(result.campusComparison[2].isPending).toBe(true);
    expect(result.pendingCampuses.map(c => c.id)).toEqual(['campus-cambe']);
  });
});

describe('AnalyticsModal', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('exibe KPIs executivos, composicao, comparativo de campus, permite filtrar por campus e fecha com Escape', () => {
    const onClose = vi.fn();

    render(<AnalyticsModal isOpen={true} onClose={onClose} />);

    expect(screen.getByRole('dialog', { name: 'Visão Geral' })).toBeInTheDocument();
    // Total 13/12 = 1.510 (aparece também no Recorde), crescimento +51%, média 1.255, aviso de pendência de Cambé
    expect(screen.getAllByText('1.510').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/\+51% vs 06\/12/)).toBeInTheDocument();
    expect(screen.getByText('1.255')).toBeInTheDocument();
    expect(screen.getByText(/2 de 3 campus/i)).toBeInTheDocument();
    expect(screen.getByText(/Comparativo por Campus/i)).toBeInTheDocument();
    expect(screen.getByText(/Manhã vs\. Noite/i)).toBeInTheDocument();

    // Filtrar para INA Centro via select
    const campusSelect = screen.getByLabelText('Filtrar por campus');
    fireEvent.change(campusSelect, { target: { value: 'campus-centro' } });

    expect(screen.getAllByText('1.250').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/\+25% vs 06\/12/)).toBeInTheDocument();
    expect(screen.queryByText(/Comparativo por Campus/i)).not.toBeInTheDocument();

    // Alternar período
    const allPeriodBtn = screen.getByRole('button', { name: 'Tudo' });
    fireEvent.click(allPeriodBtn);
    expect(allPeriodBtn).toHaveAttribute('aria-pressed', 'true');

    // Fechar com Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('quando campusId e fixo (lider de campus), filtra corretamente e oculta seletor de outros campus', () => {
    render(<AnalyticsModal isOpen={true} onClose={vi.fn()} campusId="campus-centro" />);

    expect(screen.getAllByText('1.250').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/\+25% vs 06\/12/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Filtrar por campus')).not.toBeInTheDocument();
    expect(screen.queryByText(/Comparativo por Campus/i)).not.toBeInTheDocument();
  });
});
