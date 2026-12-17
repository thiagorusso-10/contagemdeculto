import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { ExecutiveSummary, ShiftSplit } from '../../lib/analytics';

interface CompositionPanelProps {
  summary: ExecutiveSummary;
  shiftSplit: ShiftSplit;
  activeDateLabel: string | null;
}

export const CompositionPanel: React.FC<CompositionPanelProps> = ({
  summary,
  shiftSplit,
  activeDateLabel,
}) => {
  const total = summary.activeTotal;
  const pct = (value: number) =>
    total > 0 ? Math.round((value / total) * 1000) / 10 : 0;

  const segments = [
    {
      label: 'Adultos',
      value: summary.adults,
      percent: pct(summary.adults),
      barClass: 'bg-cyan-500',
      dotClass: 'bg-cyan-500',
      valueClass: 'text-slate-900 dark:text-white',
    },
    {
      label: 'INA KIDS',
      value: summary.inaKids,
      percent: pct(summary.inaKids),
      barClass: 'bg-pink-500',
      dotClass: 'bg-pink-500',
      valueClass: 'text-pink-600 dark:text-pink-300',
    },
    {
      label: 'Voluntários',
      value: summary.volunteers,
      percent: pct(summary.volunteers),
      barClass: 'bg-emerald-500',
      dotClass: 'bg-emerald-500',
      valueClass: 'text-emerald-700 dark:text-emerald-300',
    },
    {
      label: 'Visitantes',
      value: summary.visitors,
      percent: pct(summary.visitors),
      barClass: 'bg-amber-500',
      dotClass: 'bg-amber-500',
      valueClass: 'text-amber-600 dark:text-amber-300',
    },
  ];

  const fmt = (n: number) => n.toLocaleString('pt-BR');
  const fmtPct = (n: number) =>
    n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 shadow-sm h-full flex flex-col justify-between">
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Composição do Culto
          </h3>
          <span className="text-xs font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
            {activeDateLabel || '--/--'}
          </span>
        </div>

        {/* Barra proporcional segmentada */}
        <div
          aria-hidden="true"
          className="h-3 w-full rounded-full overflow-hidden bg-slate-200/80 dark:bg-slate-700/70 flex gap-0.5 mb-5"
        >
          {segments.map((seg) =>
            seg.value > 0 ? (
              <div
                key={seg.label}
                className={`h-full ${seg.barClass} transition-all duration-300`}
                style={{ width: `${Math.max(seg.percent, 2)}%` }}
              />
            ) : null
          )}
        </div>

        {/* Lista detalhada */}
        <div className="space-y-3">
          {segments.map((seg) => (
            <div key={seg.label} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2.5">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.dotClass}`} />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {seg.label}
                </span>
              </div>
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className={`font-extrabold ${seg.valueClass}`}>
                  {fmt(seg.value)}
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 w-11 text-right">
                  {fmtPct(seg.percent)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Divisão Manhã vs. Noite (quando houver os dois turnos no dia) */}
      {shiftSplit.hasBothShifts && (
        <div className="pt-4 mt-5 border-t border-slate-200/80 dark:border-slate-700/80">
          <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2.5">
            Manhã vs. Noite
          </div>
          <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 flex gap-0.5 mb-2.5">
            <div
              className="h-full bg-amber-400"
              style={{ width: `${shiftSplit.morningPercent}%` }}
            />
            <div
              className="h-full bg-indigo-500"
              style={{ width: `${shiftSplit.nightPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
              <Sun size={13} className="text-amber-500" />
              Manhã: <strong>{fmt(shiftSplit.morningTotal)}</strong> ({shiftSplit.morningPercent}%)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
              <Moon size={13} className="text-indigo-400" />
              Noite: <strong>{fmt(shiftSplit.nightTotal)}</strong> ({shiftSplit.nightPercent}%)
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
