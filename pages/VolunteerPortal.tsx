import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { CounterInput } from '../components/ui/CounterInput';
import { NeoButton } from '../components/ui/NeoButton';
import {
  Users,
  LogOut,
  Sun,
  Moon,
  Save,
  Loader2,
  CheckCircle2,
  Clock,
  Calendar,
  Pencil,
  Trash2,
} from 'lucide-react';

interface PortalSubmission {
  date: string;
  service_time: string;
  count: number;
  updated_at: string;
  synced_to_report: boolean;
}

interface VolunteerPortalData {
  campus_id: string;
  campus_name: string;
  area_id: string;
  area_name: string;
  submissions: PortalSubmission[];
}

function getTodayIso(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const VolunteerPortal: React.FC = () => {
  const { signOut, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [portalData, setPortalData] = useState<VolunteerPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [date, setDate] = useState(getTodayIso);
  const [serviceTime, setServiceTime] = useState<'09:30' | '18:30'>('18:30');
  const [count, setCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const loadPortalData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const { data, error } = await supabase.rpc('get_my_volunteer_portal_data');
      if (error) throw error;
      setPortalData(data as VolunteerPortalData);
    } catch (err: any) {
      console.error('Erro ao carregar portal de voluntários:', err);
      setErrorMsg(err?.message || 'Não foi possível carregar sua área de voluntários.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  // Sincroniza o contador com o valor já lançado para a data/turno selecionados
  useEffect(() => {
    if (!portalData) return;
    const existing = portalData.submissions.find(
      s => s.date === date && s.service_time === serviceTime
    );
    setCount(existing ? existing.count : 0);
  }, [portalData, date, serviceTime]);

  const handleSave = async () => {
    if (saving) return;
    if (!date) {
      showToast('Selecione a data do culto.', 'error');
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase.rpc('upsert_my_volunteer_submission', {
        p_date: date,
        p_service_time: serviceTime,
        p_count: count,
      });

      if (error) throw error;

      const synced = Boolean((data as any)?.synced_to_report);
      showToast(
        synced
          ? 'Contagem salva e somada automaticamente no culto!'
          : 'Contagem salva! Será puxada automaticamente quando o culto for aberto.',
        'success'
      );

      await loadPortalData();
    } catch (err: any) {
      console.error('Erro ao salvar contagem de voluntários:', err);
      showToast(err?.message || 'Erro ao salvar contagem.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const existingForSelectedSlot = portalData?.submissions.find(
    s => s.date === date && s.service_time === serviceTime
  );

  const handleEditItem = (sub: PortalSubmission) => {
    const isMorning = sub.service_time < '12:00';
    setDate(sub.date);
    setServiceTime(isMorning ? '09:30' : '18:30');
    setCount(sub.count);
    setConfirmDeleteKey(null);
    if (typeof window !== 'undefined' && window.scrollTo) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDeleteItem = async (sub: PortalSubmission) => {
    const key = `${sub.date}|${sub.service_time}`;
    if (deletingKey) return;
    setDeletingKey(key);
    try {
      const { data, error } = await supabase.rpc('delete_my_volunteer_submission', {
        p_date: sub.date,
        p_service_time: sub.service_time,
      });
      if (error) throw error;

      const synced = Boolean((data as any)?.synced_to_report);
      showToast(
        synced
          ? 'Lançamento excluído e atualizado no culto!'
          : 'Lançamento excluído com sucesso.',
        'info'
      );
      setConfirmDeleteKey(null);
      await loadPortalData();
    } catch (err: any) {
      console.error('Erro ao excluir lançamento de voluntários:', err);
      showToast(err?.message || 'Erro ao excluir lançamento.', 'error');
    } finally {
      setDeletingKey(null);
    }
  };

  const formatDateShort = (iso: string) => {
    const [, month, day] = iso.split('-');
    return `${day}/${month}`;
  };

  return (
    <div className="min-h-screen pb-16 bg-primary-bg dark:bg-slate-900 transition-colors duration-300">
      {/* Header */}
      <header className="bg-[#F8FAFC]/90 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-30">
        <div className="max-w-xl mx-auto p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-emerald-500/15 w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
              <Users className="text-emerald-600 dark:text-emerald-400" size={20} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold leading-tight text-text-main dark:text-white uppercase truncate">
                Voluntários{portalData ? ` · ${portalData.area_name}` : ''}
              </h1>
              <p className="text-xs font-medium text-text-muted dark:text-slate-400 truncate">
                {portalData ? portalData.campus_name : user?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Alternar tema"
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 transition-colors"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sair"
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto p-4 sm:p-6 space-y-6">
        {loading && !portalData ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : errorMsg ? (
          <Card accentColor="bg-red-500">
            <p className="text-sm font-bold text-red-600 dark:text-red-400 mb-2">
              Acesso não configurado
            </p>
            <p className="text-sm text-text-muted dark:text-slate-300">
              {errorMsg}
            </p>
            <p className="text-xs text-text-muted dark:text-slate-400 mt-3">
              Peça ao administrador para vincular seu campus e sua área de voluntários em Gerenciar Equipe.
            </p>
          </Card>
        ) : portalData ? (
          <>
            {/* Main Entry Card */}
            <Card accentColor="bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-700">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-text-muted dark:text-slate-400">
                      Sua Equipe
                    </p>
                    <p className="text-xl font-extrabold text-text-main dark:text-white">
                      {portalData.area_name}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-cyan-50 dark:bg-cyan-900/30 text-cyan-800 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-700/50">
                    {portalData.campus_name}
                  </span>
                </div>

                {/* Date & Shift */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="volunteer-date"
                      className="block text-xs font-bold text-text-muted dark:text-slate-400 uppercase tracking-wider mb-1.5"
                    >
                      Data do Culto
                    </label>
                    <input
                      id="volunteer-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full h-12 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-text-main dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-primary appearance-none"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-bold text-text-muted dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Turno do Culto
                    </span>
                    <div className="grid grid-cols-2 gap-2 h-12">
                      <button
                        type="button"
                        onClick={() => setServiceTime('09:30')}
                        className={`rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-colors ${
                          serviceTime === '09:30'
                            ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-text-muted dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                        }`}
                      >
                        <Sun size={15} />
                        MANHÃ
                      </button>
                      <button
                        type="button"
                        onClick={() => setServiceTime('18:30')}
                        className={`rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-colors ${
                          serviceTime === '18:30'
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-text-muted dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        <Moon size={15} />
                        NOITE
                      </button>
                    </div>
                  </div>
                </div>

                {/* Big Counter */}
                <CounterInput
                  label={`Voluntários — ${portalData.area_name}`}
                  value={count}
                  onChange={setCount}
                />

                {existingForSelectedSlot && (
                  <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 bg-cyan-50/80 dark:bg-cyan-950/30 border border-cyan-200/80 dark:border-cyan-800/50 rounded-xl px-3 py-2 text-center">
                    Editando lançamento existente de {formatDateShort(date)} ({serviceTime === '09:30' ? 'MANHÃ' : 'NOITE'})
                  </p>
                )}

                <NeoButton
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  size="lg"
                  className="w-full"
                  icon={saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                >
                  {saving
                    ? 'SALVANDO...'
                    : existingForSelectedSlot
                      ? 'ATUALIZAR CONTAGEM'
                      : 'SALVAR CONTAGEM'}
                </NeoButton>
              </div>
            </Card>

            {/* Recent Submissions */}
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted dark:text-slate-400 flex items-center gap-1.5 px-1">
                <Calendar size={14} />
                Últimos lançamentos de {portalData.area_name}
              </h2>

              {portalData.submissions.length === 0 ? (
                <Card className="text-center py-8 border-dashed">
                  <p className="text-sm font-semibold text-text-muted dark:text-slate-400">
                    Nenhum lançamento enviado ainda.
                  </p>
                </Card>
              ) : (
                <div className="space-y-2">
                  {portalData.submissions.map((sub) => {
                    const isMorning = sub.service_time < '12:00';
                    const isSelected = sub.date === date && sub.service_time === serviceTime;
                    const itemKey = `${sub.date}|${sub.service_time}`;
                    const isConfirming = confirmDeleteKey === itemKey;
                    const isDeleting = deletingKey === itemKey;

                    return (
                      <div
                        key={itemKey}
                        className={`w-full p-3.5 rounded-2xl border transition-colors ${
                          isSelected
                            ? 'bg-cyan-50/80 dark:bg-cyan-950/30 border-cyan-300 dark:border-cyan-700'
                            : 'bg-[#F8FAFC] dark:bg-slate-800 border-slate-200/90 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                            <span className="font-mono font-bold text-sm text-text-main dark:text-white">
                              {formatDateShort(sub.date)}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${
                                isMorning
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800/50'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-300 dark:border-indigo-800/50'
                              }`}
                            >
                              {isMorning ? <Sun size={10} /> : <Moon size={10} />}
                              {isMorning ? 'MANHÃ' : 'NOITE'}
                            </span>
                            {sub.synced_to_report ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 size={13} />
                                No culto
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                <Clock size={13} />
                                Aguardando culto
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 mr-1">
                              {sub.count}
                            </span>
                            <button
                              type="button"
                              aria-label={`Editar lançamento de ${formatDateShort(sub.date)}`}
                              title="Editar"
                              onClick={() => handleEditItem(sub)}
                              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/80 text-slate-600 dark:text-slate-200 hover:bg-cyan-100 hover:text-cyan-700 dark:hover:bg-cyan-900/40 dark:hover:text-cyan-300 transition-colors"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Excluir lançamento de ${formatDateShort(sub.date)}`}
                              title="Excluir"
                              onClick={() => setConfirmDeleteKey(isConfirming ? null : itemKey)}
                              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/80 text-slate-600 dark:text-slate-200 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/40 dark:hover:text-red-400 transition-colors"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        {isConfirming && (
                          <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                              Excluir este lançamento?
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteKey(null)}
                                className="px-3 py-1 rounded-lg text-xs font-bold bg-white dark:bg-slate-700 text-text-muted dark:text-slate-200 border border-slate-200 dark:border-slate-600"
                              >
                                Não
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleDeleteItem(sub)}
                                className="px-3 py-1 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
                              >
                                {isDeleting ? 'Excluindo...' : 'Sim, excluir'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
};
