import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { VolunteerModal } from '../components/VolunteerModal';
import { ReportDetailsModal } from '../components/ReportDetailsModal';
import { ReportForm } from '../pages/ReportForm';
import { Report } from '../types';

const mockUseAuth = vi.fn();
const mockUseStore = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../context/StoreContext', () => ({
  useStore: () => mockUseStore(),
}));

describe('VolunteerModal — digitação direta e botões', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseStore.mockReturnValue({
      volunteerAreas: [
        { id: 'a1', name: 'Áudio' },
        { id: 'a2', name: 'Louvor' },
      ],
      addVolunteerArea: vi.fn(),
    });
  });

  it('permite digitar número diretamente, ignora caracteres não numéricos e combina com botões +/-', () => {
    const onChange = vi.fn();
    const onClose = vi.fn();

    render(
      <VolunteerModal
        isOpen={true}
        onClose={onClose}
        breakdown={{ a1: 5, a2: 0 }}
        onChange={onChange}
      />
    );

    const louvorInput = screen.getByLabelText('Voluntários em Louvor') as HTMLInputElement;
    fireEvent.change(louvorInput, { target: { value: '18abc' } });
    expect(louvorInput.value).toBe('18');

    fireEvent.click(screen.getByLabelText('Aumentar Louvor'));
    expect(louvorInput.value).toBe('19');

    fireEvent.click(screen.getByLabelText('Diminuir Áudio'));
    expect((screen.getByLabelText('Voluntários em Áudio') as HTMLInputElement).value).toBe('4');

    // Total selecionado = 19 + 4 = 23
    expect(screen.getByText('23')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /CONFIRMAR/i }));
    expect(onChange).toHaveBeenCalledWith({ a1: 4, a2: 19 });
  });
});

describe('ReportForm — INA KIDS unificado com preservação de lançamentos anteriores', () => {
  const addReport = vi.fn();
  const updateReport = vi.fn();
  const deleteReport = vi.fn();
  const addPreacher = vi.fn();

  const legacyReport: Report = {
    id: 'rep-legacy',
    campusId: 'c1',
    date: '2026-10-05',
    time: '09:30',
    preacherId: 'p1',
    attendance: {
      adults: 100,
      kids: 10,
      visitors: 8,
      teens: 5,
      volunteers: 12,
    },
    volunteerBreakdown: { a1: 12 },
    notes: 'Culto antigo',
    createdAt: 1700000000000,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    addReport.mockResolvedValue(undefined);
    updateReport.mockResolvedValue(undefined);

    mockUseAuth.mockReturnValue({
      role: 'admin',
      assignedCampusId: null,
    });

    mockUseStore.mockReturnValue({
      campuses: [{ id: 'c1', name: 'INA Centro', color: 'bg-neo-yellow' }],
      preachers: [{ id: 'p1', name: 'Pr. Davi' }],
      volunteerAreas: [{ id: 'a1', name: 'Áudio' }],
      volunteerSubmissions: [],
      reports: [legacyReport],
      addReport,
      updateReport,
      deleteReport,
      addPreacher,
    });
  });

  it('em novo relatório exibe INA KIDS (sem Crianças/Pré-Adolesc.) e salva em kids com teens=0', async () => {
    render(
      <MemoryRouter initialEntries={['/report/new']}>
        <Routes>
          <Route path="/report/new" element={<ReportForm />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByLabelText('INA KIDS')).toBeInTheDocument();
    expect(screen.queryByLabelText('Crianças')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Pré-Adolesc.')).not.toBeInTheDocument();

    // Seleciona preletor
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[2], { target: { value: 'p1' } });

    fireEvent.change(screen.getByLabelText('Adultos'), { target: { value: '200' } });
    fireEvent.change(screen.getByLabelText('INA KIDS'), { target: { value: '42' } });
    fireEvent.change(screen.getByLabelText('Visitas'), { target: { value: '15' } });

    fireEvent.click(screen.getByRole('button', { name: /SALVAR RELATÓRIO/i }));

    await waitFor(() => {
      expect(addReport).toHaveBeenCalledTimes(1);
    });

    const saved = addReport.mock.calls[0][0] as Report;
    expect(saved.attendance.adults).toBe(200);
    expect(saved.attendance.kids).toBe(42);
    expect(saved.attendance.teens).toBe(0);
    expect(saved.attendance.visitors).toBe(15);
  });

  it('ao editar relatório antigo sem alterar INA KIDS, preserva kids e teens originais no banco', async () => {
    render(
      <MemoryRouter initialEntries={['/report/edit/rep-legacy']}>
        <Routes>
          <Route path="/report/edit/:id" element={<ReportForm />} />
        </Routes>
      </MemoryRouter>
    );

    const inaKidsInput = screen.getByLabelText('INA KIDS') as HTMLInputElement;
    expect(inaKidsInput.value).toBe('15'); // 10 kids + 5 teens

    fireEvent.change(screen.getByPlaceholderText('Algo especial aconteceu?'), {
      target: { value: 'Observação atualizada' },
    });

    fireEvent.click(screen.getByRole('button', { name: /SALVAR RELATÓRIO/i }));

    await waitFor(() => {
      expect(updateReport).toHaveBeenCalledTimes(1);
    });

    const updated = updateReport.mock.calls[0][0] as Report;
    expect(updated.attendance.kids).toBe(10);
    expect(updated.attendance.teens).toBe(5);
    expect(updated.notes).toBe('Observação atualizada');
  });

  it('ao editar relatório antigo e alterar INA KIDS, grava o novo valor unificado em kids com teens=0', async () => {
    render(
      <MemoryRouter initialEntries={['/report/edit/rep-legacy']}>
        <Routes>
          <Route path="/report/edit/:id" element={<ReportForm />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('INA KIDS'), { target: { value: '22' } });
    fireEvent.click(screen.getByRole('button', { name: /SALVAR RELATÓRIO/i }));

    await waitFor(() => {
      expect(updateReport).toHaveBeenCalledTimes(1);
    });

    const updated = updateReport.mock.calls[0][0] as Report;
    expect(updated.attendance.kids).toBe(22);
    expect(updated.attendance.teens).toBe(0);
  });

  it('preenche data automaticamente via ?date= e exibe alerta de culto duplicado', () => {
    render(
      <MemoryRouter initialEntries={['/report/new?campusId=c1&date=2026-10-05']}>
        <Routes>
          <Route path="/report/new" element={<ReportForm />} />
        </Routes>
      </MemoryRouter>
    );

    // legacyReport é de 2026-10-05 09:30 (MANHÃ); muda o turno para MANHÃ para disparar aviso de duplicidade
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[1], { target: { value: '09:30' } });

    expect(screen.getByText(/Já existe um lançamento para este campus em/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Abrir lançamento existente/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /SALVAR MESMO ASSIM/i })).toBeInTheDocument();
  });

  it('permite apagar número com Backspace no CounterInput e normaliza para 0 ao sair do campo', () => {
    render(
      <MemoryRouter initialEntries={['/report/new']}>
        <Routes>
          <Route path="/report/new" element={<ReportForm />} />
        </Routes>
      </MemoryRouter>
    );

    const adultosInput = screen.getByLabelText('Adultos') as HTMLInputElement;
    fireEvent.change(adultosInput, { target: { value: '' } });
    expect(adultosInput.value).toBe('');

    fireEvent.blur(adultosInput);
    expect(adultosInput.value).toBe('0');

    fireEvent.change(adultosInput, { target: { value: '150' } });
    expect(adultosInput.value).toBe('150');
  });

  it('ReportDetailsModal exibe observações e áreas de voluntários sem botão EDITAR para global_viewer', () => {
    render(
      <ReportDetailsModal
        report={legacyReport}
        campusName="INA Centro"
        preacherName="Pr. Davi"
        accentClass="bg-pop-yellow"
        canEdit={false}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('INA Centro')).toBeInTheDocument();
    expect(screen.getByText('Culto antigo')).toBeInTheDocument();
    expect(screen.getByText('Áudio')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument(); // INA KIDS = 10 + 5
    expect(screen.queryByRole('button', { name: /EDITAR/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^FECHAR$/ })).toBeInTheDocument();
  });

  it('ao excluir relatório como admin, pede confirmação inline e executa deleteReport sem erro', async () => {
    deleteReport.mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/report/edit/rep-legacy']}>
        <Routes>
          <Route path="/report/edit/:id" element={<ReportForm />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /EXCLUIR/i }));
    expect(screen.getByText(/Tem certeza que deseja excluir este relatório\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sim, excluir/i }));

    await waitFor(() => {
      expect(deleteReport).toHaveBeenCalledWith('rep-legacy');
    });
  });
});
