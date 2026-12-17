import React, { useEffect } from 'react';
import { X, Calendar, User, Sun, Moon, Users, FileText, Pencil } from 'lucide-react';
import { Report } from '../types';
import { useStore } from '../context/StoreContext';
import { formatServiceTime } from '../lib/utils';
import { getReportInaKids, getReportTotal } from '../lib/summary';
import { NeoButton } from './ui/NeoButton';

interface ReportDetailsModalProps {
  report: Report | null;
  campusName: string;
  preacherName: string;
  accentClass: string;
  canEdit: boolean;
  onClose: () => void;
  onEdit?: (reportId: string) => void;
}

export const ReportDetailsModal: React.FC<ReportDetailsModalProps> = ({
  report,
  campusName,
  preacherName,
  accentClass,
  canEdit,
  onClose,
  onEdit,
}) => {
  const { volunteerAreas } = useStore();

  useEffect(() => {
    if (!report) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [report, onClose]);

  if (!report) return null;

  const [year, month, day] = report.date.split('-');
  const formattedDate = `${day}/${month}/${year}`;
  const timeLabel = formatServiceTime(report.time);
  const isMorning = timeLabel.includes('MANHÃ');
  const inaKids = getReportInaKids(report);
  const total = getReportTotal(report);

  const areaNameById = new Map(volunteerAreas.map(a => [a.id, a.name]));
  const breakdownEntries = Object.entries(report.volunteerBreakdown || {})
    .filter(([, count]) => Number(count) > 0)
    .map(([areaId, count]) => ({
      id: areaId,
      name: areaNameById.get(areaId) || 'Área',
      count: Number(count),
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes do culto de ${campusName}`}
        className="relative bg-white dark:bg-slate-800 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-gray-100 dark:border-slate-700"
      >
        {/* Top Accent */}
        <div className={`h-2 w-full ${accentClass}`} />

        {/* Header */}
        <div className="p-5 pb-4 border-b border-gray-100 dark:border-slate-700 flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h2 className="text-lg font-extrabold uppercase tracking-tight text-text-main dark:text-white">
              {campusName}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-text-muted dark:text-slate-300">
              <span className="inline-flex items-center gap-1 bg-gray-100 dark:bg-slate-700 px-2 py-0.5 rounded-md tabular-nums">
                <Calendar size={12} />
                {formattedDate}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border uppercase text-[10px] font-bold ${
                  isMorning
                    ? 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-900/40'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-900/40'
                }`}
              >
                {isMorning ? <Sun size={10} /> : <Moon size={10} />}
                {timeLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-text-muted dark:text-slate-300 pt-0.5">
              <User size={14} className="text-primary shrink-0" />
              <span>{preacherName}</span>
            </div>
          </div>

          <button
            type="button"
            aria-label="Fechar detalhes"
            onClick={onClose}
            className="p-2 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 max-h-[65vh] overflow-y-auto space-y-5">
          {/* Grand Total */}
          <div className="bg-slate-900 dark:bg-slate-950 text-white rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Público Total</p>
              <p className="text-3xl font-extrabold tabular-nums leading-tight mt-0.5">
                {total.toLocaleString('pt-BR')}
              </p>
            </div>
            <Users size={32} className="text-primary/80" />
          </div>

          {/* 4-column breakdown */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Adultos', val: report.attendance.adults, color: 'text-cyan-600 dark:text-cyan-400' },
              { label: 'INA KIDS', val: inaKids, color: 'text-pink-500 dark:text-pink-400' },
              { label: 'Visitas', val: report.attendance.visitors, color: 'text-amber-500 dark:text-amber-400' },
              { label: 'Volunt.', val: report.attendance.volunteers, color: 'text-green-600 dark:text-green-400' },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col items-center bg-gray-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-gray-100 dark:border-slate-700/60"
              >
                <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-slate-400 mb-1">
                  {item.label}
                </span>
                <span className={`font-extrabold text-xl tabular-nums leading-none ${item.color}`}>
                  {item.val}
                </span>
              </div>
            ))}
          </div>

          {/* Volunteer Areas Breakdown */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted dark:text-slate-400 mb-2 flex items-center gap-1.5">
              <Users size={14} className="text-cta" />
              Voluntários por Área
            </h3>
            {breakdownEntries.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                {breakdownEntries.map(entry => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-900/50 border border-gray-100 dark:border-slate-700/60 text-sm"
                  >
                    <span className="font-medium text-text-main dark:text-slate-200 truncate pr-2">{entry.name}</span>
                    <span className="font-bold tabular-nums text-cta">{entry.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-muted dark:text-slate-400 italic">
                Detalhamento por área não informado.
              </p>
            )}
          </div>

          {/* Notes */}
          {report.notes && report.notes.trim().length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted dark:text-slate-400 mb-2 flex items-center gap-1.5">
                <FileText size={14} className="text-primary" />
                Observações
              </h3>
              <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-900/50 border border-gray-100 dark:border-slate-700/60 text-sm text-text-main dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {report.notes}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 dark:border-slate-700 bg-gray-50/60 dark:bg-slate-900/40 flex items-center justify-end gap-2">
          {canEdit && onEdit && (
            <NeoButton
              type="button"
              variant="secondary"
              size="sm"
              icon={<Pencil size={15} />}
              onClick={() => onEdit(report.id)}
            >
              EDITAR
            </NeoButton>
          )}
          <NeoButton type="button" size="sm" onClick={onClose}>
            FECHAR
          </NeoButton>
        </div>
      </div>
    </div>
  );
};
