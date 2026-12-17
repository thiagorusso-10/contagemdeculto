import React, { useEffect, useMemo, useState } from 'react';
import { X, TrendingUp, AlertCircle, Building2, ChevronDown } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { buildExecutiveAnalytics, AnalyticsPeriod } from '../../lib/analytics';
import { ExecutiveSummaryCards } from './ExecutiveSummaryCards';
import { WeeklyTrendChart } from './WeeklyTrendChart';
import { CompositionPanel } from './CompositionPanel';
import { CampusComparisonPanel } from './CampusComparisonPanel';
import { NeoButton } from '../ui/NeoButton';

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  campusId?: string;
}

const PERIOD_OPTIONS: Array<{ value: AnalyticsPeriod; label: string }> = [
  { value: '8', label: '8 cultos' },
  { value: '12', label: '3 meses' },
  { value: 'all', label: 'Tudo' },
];

export const AnalyticsModal: React.FC<AnalyticsModalProps> = ({
  isOpen,
  onClose,
  campusId,
}) => {
  const { reports, campuses } = useStore();
  const isCampusLocked = Boolean(campusId);

  const [selectedCampusId, setSelectedCampusId] = useState<string>(campusId ?? '');
  const [period, setPeriod] = useState<AnalyticsPeriod>('8');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    if (campusId) {
      setSelectedCampusId(campusId);
      setSelectedDate(null);
    }
  }, [campusId]);

  const effectiveCampusId = isCampusLocked ? campusId : selectedCampusId || undefined;

  const analytics = useMemo(
    () =>
      buildExecutiveAnalytics({
        reports,
        campuses,
        selectedCampusId: effectiveCampusId,
        period,
        selectedDate,
      }),
    [reports, campuses, effectiveCampusId, period, selectedDate]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeCampusName = effectiveCampusId
    ? campuses.find(c => c.id === effectiveCampusId)?.name || 'Campus selecionado'
    : 'Todos os campus';

  const handleCampusChange = (nextCampusId: string) => {
    if (isCampusLocked) return;
    setSelectedCampusId(nextCampusId);
    setSelectedDate(null);
  };

  const handlePeriodChange = (nextPeriod: AnalyticsPeriod) => {
    setPeriod(nextPeriod);
    setSelectedDate(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Visão Geral"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-5xl bg-[#EEF4F8] dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header Executivo */}
        <div className="bg-[#F8FAFC] dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 px-5 sm:px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
                <TrendingUp size={20} strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
                  Visão Geral · {activeCampusName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Acompanhamento executivo de presença e saúde da igreja
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar análise"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <X size={20} />
            </button>
          </div>

          {/* Barra de Filtros */}
          <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {!isCampusLocked && campuses.length > 0 ? (
              <div className="relative flex items-center sm:min-w-[230px]">
                <Building2
                  size={15}
                  className="absolute left-3 text-slate-400 pointer-events-none"
                />
                <select
                  aria-label="Filtrar por campus"
                  value={selectedCampusId}
                  onChange={(e) => handleCampusChange(e.target.value)}
                  className="w-full h-9 py-0 pl-9 pr-9 appearance-none rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold leading-9 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 cursor-pointer"
                >
                  <option value="">Todos os campus</option>
                  {campuses.map((campus) => (
                    <option key={campus.id} value={campus.id}>
                      {campus.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  className="absolute right-3 text-slate-400 pointer-events-none"
                />
              </div>
            ) : (
              <div />
            )}

            {/* Controle Segmentado de Período */}
            <div
              role="group"
              aria-label="Período da análise"
              className="inline-flex rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1 border border-slate-200/80 dark:border-slate-700/80 self-start sm:self-auto"
            >
              {PERIOD_OPTIONS.map((opt) => {
                const isActive = period === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handlePeriodChange(opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      isActive
                        ? 'bg-white dark:bg-slate-700 text-cyan-700 dark:text-cyan-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Conteúdo */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {!analytics.hasData ? (
            <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-10 text-center">
              <p className="text-base font-bold text-slate-700 dark:text-slate-200">
                Ainda não há cultos lançados para este filtro.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Selecione outro campus ou aguarde o primeiro lançamento.
              </p>
            </div>
          ) : (
            <>
              {/* Aviso discreto quando houver campus pendente na data ativa */}
              {!effectiveCampusId && analytics.pendingCampuses.length > 0 && (
                <div className="mb-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 px-4 py-2.5 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <AlertCircle size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    <strong>
                      {analytics.submittedCampusCount} de {analytics.totalCampusCount} campus
                    </strong>{' '}
                    lançados em {analytics.activeDateLabel} · Pendente:{' '}
                    {analytics.pendingCampuses.map(c => c.name).join(', ')}
                  </span>
                </div>
              )}

              {/* 4 KPIs Executivos */}
              <ExecutiveSummaryCards
                summary={analytics.summary}
                activeDateLabel={analytics.activeDateLabel}
                previousDateLabel={analytics.previousDateLabel}
              />

              {/* Gráfico de Evolução + Composição Real */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <WeeklyTrendChart
                    data={analytics.trend}
                    averageTotal={analytics.summary.averageTotal}
                    activeDate={analytics.activeDate}
                    isLatestSelected={analytics.isLatestSelected}
                    onSelectDate={(isoDate) => setSelectedDate(isoDate)}
                    onResetDate={() => setSelectedDate(null)}
                  />
                </div>

                <div>
                  <CompositionPanel
                    summary={analytics.summary}
                    shiftSplit={analytics.shiftSplit}
                    activeDateLabel={analytics.activeDateLabel}
                  />
                </div>
              </div>

              {/* Comparativo por Campus (visão global) */}
              {!effectiveCampusId && (
                <CampusComparisonPanel
                  items={analytics.campusComparison}
                  activeDateLabel={analytics.activeDateLabel}
                  onSelectCampus={(id) => handleCampusChange(id)}
                />
              )}
            </>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 flex items-center justify-between gap-3">
          {!isCampusLocked && effectiveCampusId ? (
            <button
              type="button"
              onClick={() => handleCampusChange('')}
              className="text-xs font-bold text-cyan-700 dark:text-cyan-300 hover:underline"
            >
              ← Ver todos os campus
            </button>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {analytics.trend.length} {analytics.trend.length === 1 ? 'data analisada' : 'datas analisadas'}
            </span>
          )}
          <NeoButton onClick={onClose} size="md">
            Fechar
          </NeoButton>
        </div>
      </div>
    </div>
  );
};
