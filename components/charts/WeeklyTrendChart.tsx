import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  ReferenceLine,
} from 'recharts';
import { RotateCcw } from 'lucide-react';
import { AnalyticsTrendPoint } from '../../lib/analytics';

interface WeeklyTrendChartProps {
  data: AnalyticsTrendPoint[];
  averageTotal: number;
  activeDate: string | null;
  isLatestSelected: boolean;
  onSelectDate: (isoDate: string) => void;
  onResetDate: () => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: AnalyticsTrendPoint }>;
}

const CustomTrendTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const fmt = (n: number) => n.toLocaleString('pt-BR');

  return (
    <div className="rounded-xl bg-slate-900 text-white border border-slate-700 shadow-2xl px-3.5 py-3 text-xs min-w-[175px]">
      <div className="font-bold text-cyan-300 mb-1.5">Culto {point.date}</div>
      <div className="text-base font-extrabold tabular-nums text-white mb-2">
        {fmt(point.total)} <span className="text-xs font-medium text-slate-300">pessoas</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-2 border-t border-slate-700/80 text-[11px] tabular-nums">
        <span className="text-slate-300">
          Adultos: <strong className="text-white">{fmt(point.adults)}</strong>
        </span>
        <span className="text-pink-300">
          Kids: <strong className="text-white">{fmt(point.inaKids)}</strong>
        </span>
        <span className="text-emerald-300">
          Volunt.: <strong className="text-white">{fmt(point.volunteers)}</strong>
        </span>
        <span className="text-amber-300">
          Visitas: <strong className="text-white">{fmt(point.visitors)}</strong>
        </span>
      </div>
    </div>
  );
};

export const WeeklyTrendChart: React.FC<WeeklyTrendChartProps> = ({
  data,
  averageTotal,
  activeDate,
  isLatestSelected,
  onSelectDate,
  onResetDate,
}) => {
  const handleBarClick = (entry: any) => {
    const isoDate = entry?.fullDate ?? entry?.payload?.fullDate;
    if (typeof isoDate === 'string') {
      onSelectDate(isoDate);
    }
  };

  return (
    <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 shadow-sm h-full flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Evolução da Presença
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Linha tracejada indica a média do período ({averageTotal.toLocaleString('pt-BR')})
          </p>
        </div>

        {!isLatestSelected && (
          <button
            type="button"
            onClick={onResetDate}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-300 hover:underline"
          >
            <RotateCcw size={13} />
            Voltar ao mais recente
          </button>
        )}
      </div>

      <div className="h-[240px] w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.2} />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
              dy={8}
              interval={data.length > 14 ? 'preserveStartEnd' : 0}
              angle={data.length > 8 ? -45 : 0}
              textAnchor={data.length > 8 ? 'end' : 'middle'}
              height={data.length > 8 ? 48 : 30}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              width={46}
            />
            <Tooltip
              cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
              content={<CustomTrendTooltip />}
            />
            {averageTotal > 0 && (
              <ReferenceLine
                y={averageTotal}
                stroke="#94a3b8"
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
            )}
            <Bar
              dataKey="total"
              radius={[6, 6, 0, 0]}
              maxBarSize={46}
              onClick={handleBarClick}
              cursor="pointer"
            >
              {data.map((entry) => {
                const isActive = entry.fullDate === activeDate;
                return (
                  <Cell
                    key={`cell-${entry.fullDate}`}
                    fill={isActive ? '#06b6d4' : '#0284c7'}
                    opacity={isActive ? 1 : isLatestSelected ? 0.65 : 0.4}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="text-center text-xs text-slate-500 dark:text-slate-400 mt-3">
        Toque em qualquer coluna para inspecionar os números daquela data
      </div>
    </div>
  );
};
