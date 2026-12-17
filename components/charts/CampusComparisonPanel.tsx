import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { CampusComparisonItem } from '../../lib/analytics';
import { getCampusColorBg } from '../../lib/utils';

interface CampusComparisonPanelProps {
  items: CampusComparisonItem[];
  activeDateLabel: string | null;
  onSelectCampus: (campusId: string) => void;
}

export const CampusComparisonPanel: React.FC<CampusComparisonPanelProps> = ({
  items,
  activeDateLabel,
  onSelectCampus,
}) => {
  if (items.length <= 1) return null;

  const maxTotal = Math.max(...items.map(i => i.total), 1);
  const fmt = (n: number) => n.toLocaleString('pt-BR');
  const fmtPct = (n: number) =>
    n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <div className="mt-5 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Comparativo por Campus · {activeDateLabel || '--/--'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Toque em um campus para abrir o histórico individual dele
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const barBg = getCampusColorBg(item.campus.name);
          const barWidth = item.isPending ? 0 : Math.max((item.total / maxTotal) * 100, 4);

          return (
            <button
              key={item.campus.id}
              type="button"
              onClick={() => onSelectCampus(item.campus.id)}
              className="w-full text-left group rounded-xl px-3 py-2.5 hover:bg-slate-100/90 dark:hover:bg-slate-700/50 transition-colors"
            >
              <div className="flex items-center justify-between gap-3 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${barBg}`} />
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-cyan-700 dark:group-hover:text-cyan-300 transition-colors">
                    {item.campus.name}
                  </span>
                </div>

                {item.isPending ? (
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-300 shrink-0">
                    Pendente nesta data
                  </span>
                ) : (
                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    {item.growthPercent !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-xs font-bold ${
                          item.growthPercent >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {item.growthPercent >= 0 ? (
                          <TrendingUp size={12} />
                        ) : (
                          <TrendingDown size={12} />
                        )}
                        {item.growthPercent >= 0 ? '+' : ''}
                        {item.growthPercent}%
                      </span>
                    )}
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {fmtPct(item.sharePercent)}%
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white min-w-[44px] text-right">
                      {fmt(item.total)}
                    </span>
                  </div>
                )}
              </div>

              <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-700/70 overflow-hidden">
                {!item.isPending && (
                  <div
                    className={`h-full rounded-full ${barBg} transition-all duration-300`}
                    style={{ width: `${barWidth}%` }}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
