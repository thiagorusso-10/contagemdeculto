import React from 'react';
import { TrendingUp, TrendingDown, Users, UserPlus, HeartHandshake, BarChart3 } from 'lucide-react';
import { ExecutiveSummary } from '../../lib/analytics';

interface ExecutiveSummaryCardsProps {
  summary: ExecutiveSummary;
  activeDateLabel: string | null;
  previousDateLabel: string | null;
}

export const ExecutiveSummaryCards: React.FC<ExecutiveSummaryCardsProps> = ({
  summary,
  activeDateLabel,
  previousDateLabel,
}) => {
  const {
    activeTotal,
    growthPercent,
    averageTotal,
    vsAveragePercent,
    peakTotal,
    peakDateLabel,
    visitors,
    volunteers,
    visitorPercent,
    volunteerPercent,
  } = summary;

  const fmt = (n: number) => n.toLocaleString('pt-BR');
  const fmtPct = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
      {/* 1. Público do Culto Selecionado */}
      <div className="relative overflow-hidden rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-sm">
        <div className="h-1 w-full bg-gradient-to-r from-cyan-400 to-sky-500" />
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Público · {activeDateLabel || '--/--'}
            </span>
            <Users size={15} className="text-cyan-600 dark:text-cyan-400 shrink-0" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white leading-none">
            {fmt(activeTotal)}
          </div>
          <div className="mt-2.5 min-h-[20px] flex items-center">
            {growthPercent !== null && previousDateLabel ? (
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${
                  growthPercent >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {growthPercent >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {growthPercent >= 0 ? '+' : ''}
                {growthPercent}% vs {previousDateLabel}
              </span>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Sem culto anterior
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Média do Período + Recorde */}
      <div className="relative overflow-hidden rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-sm">
        <div className="h-1 w-full bg-gradient-to-r from-indigo-400 to-violet-500" />
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Média do Período
            </span>
            <BarChart3 size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white leading-none">
            {fmt(averageTotal)}
          </div>
          <div className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums leading-snug">
            {vsAveragePercent !== null && (
              <span
                className={`font-bold mr-1.5 ${
                  vsAveragePercent >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {vsAveragePercent >= 0 ? '+' : ''}
                {vsAveragePercent}% vs média
              </span>
            )}
            {peakDateLabel && (
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Recorde: <strong className="text-slate-700 dark:text-slate-200">{fmt(peakTotal)}</strong> ({peakDateLabel})
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Visitantes */}
      <div className="relative overflow-hidden rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-sm">
        <div className="h-1 w-full bg-gradient-to-r from-amber-400 to-orange-500" />
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Visitantes
            </span>
            <UserPlus size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-amber-600 dark:text-amber-300 leading-none">
            {fmt(visitors)}
          </div>
          <div className="mt-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
            {fmtPct(visitorPercent)}% do público
          </div>
        </div>
      </div>

      {/* 4. Voluntários */}
      <div className="relative overflow-hidden rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-sm">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-400 to-teal-500" />
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Voluntários
            </span>
            <HeartHandshake size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-300 leading-none">
            {fmt(volunteers)}
          </div>
          <div className="mt-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
            {fmtPct(volunteerPercent)}% servindo
          </div>
        </div>
      </div>
    </div>
  );
};
