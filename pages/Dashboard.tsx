import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/ui/Card';
import { getCampusColorBg } from '../lib/utils';
import {
  buildWhatsAppSummary,
  getCampusSubmissionStatus,
  getDashboardOverview,
  getReportTotal,
} from '../lib/summary';
import {
  Settings,
  Plus,
  Users,
  Church,
  Calendar,
  LogOut,
  Sun,
  Moon,
  TrendingUp,
  TrendingDown,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { WhatsNewModal } from '../components/WhatsNewModal';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { lazyWithRetry } from '../lib/lazyWithRetry';

const loadAnalyticsModal = () =>
  import('../components/charts/AnalyticsModal').then(m => ({ default: m.AnalyticsModal }));

const AnalyticsModal = lazyWithRetry(loadAnalyticsModal, 'analytics-modal');

const preloadAnalytics = () => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  loadAnalyticsModal().catch(() => {});
};

export const Dashboard: React.FC = () => {
  const { campuses, reports } = useStore();
  const { assignedCampusId, role, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const visibleCampuses = useMemo(() => {
    if (role === 'admin' || role === 'global_viewer') {
      return campuses;
    }
    if (assignedCampusId) {
      return campuses.filter(c => c.id === assignedCampusId);
    }
    return [];
  }, [campuses, assignedCampusId, role]);

  const getLastReportSummary = (campusId: string) => {
    const campusReports = reports.filter(r => r.campusId === campusId);
    if (campusReports.length === 0) return null;

    campusReports.sort((a, b) => b.date.localeCompare(a.date));
    const latestDate = campusReports[0].date;
    const reportsOnLatestDate = campusReports.filter(r => r.date === latestDate);

    const total = reportsOnLatestDate.reduce((acc, r) => acc + getReportTotal(r), 0);

    const [, month, day] = latestDate.split('-');
    return { date: `${day}/${month}`, total };
  };

  const scopedReports = useMemo(() => {
    if (role === 'campus_leader' && assignedCampusId) {
      return reports.filter(r => r.campusId === assignedCampusId);
    }
    return reports;
  }, [reports, role, assignedCampusId]);

  const overview = useMemo(() => getDashboardOverview(scopedReports), [scopedReports]);
  const latestDate = overview.latestDate;

  const submissionStatus = useMemo(
    () => getCampusSubmissionStatus(campuses, reports, latestDate),
    [campuses, reports, latestDate]
  );

  const whatsAppText = useMemo(
    () => buildWhatsAppSummary(campuses, reports, latestDate),
    [campuses, reports, latestDate]
  );

  const canCopyWhatsApp = (role === 'admin' || role === 'global_viewer') && whatsAppText.length > 0;
  const canViewAnalytics = role === 'admin' || role === 'global_viewer' || role === 'campus_leader';
  const analyticsCampusId = (role === 'campus_leader' && assignedCampusId) ? assignedCampusId : undefined;

  useEffect(() => {
    if (!canViewAnalytics) return;
    const timer = window.setTimeout(() => {
      preloadAnalytics();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [canViewAnalytics]);

  const handleCopyWhatsApp = async () => {
    if (!whatsAppText) return;
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(whatsAppText);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      const textarea = document.createElement('textarea');
      textarea.value = whatsAppText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      try {
        textarea.focus();
        textarea.select();
        copied = document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }

    if (!copied) return;

    setCopiedSummary(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedSummary(false);
    }, 2500);
  };

  return (
    <div className="min-h-screen pb-24 page-transition">
      {/* Pop-up de novidades (exibido 1 vez por versão para todos os usuários) */}
      <WhatsNewModal />

      {/* Analytics Modal (carregado sob demanda com retry automático e ErrorBoundary local) */}
      {showAnalytics && (
        <ErrorBoundary
          inline
          fallbackTitle="Não foi possível carregar a análise detalhada."
          onReset={() => setShowAnalytics(false)}
        >
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
              >
                <div className="rounded-3xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 px-8 py-6 shadow-2xl flex items-center gap-4">
                  <div className="w-6 h-6 rounded-full border-2 border-cyan-500 border-t-transparent animate-spin" />
                  <span className="text-sm font-bold text-slate-800 dark:text-white">
                    Carregando análise...
                  </span>
                </div>
              </div>
            }
          >
            <AnalyticsModal
              isOpen={showAnalytics}
              onClose={() => setShowAnalytics(false)}
              campusId={analyticsCampusId}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* Header */}
      <header className="bg-[#F8FAFC]/90 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-30 transition-colors duration-300">
        <div className="max-w-6xl mx-auto p-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 w-10 h-10 rounded-xl flex items-center justify-center">
              <Church className="text-primary" size={20} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-text-main dark:text-white">
                CONTAGEM<br />DE CULTO
              </h1>
            </div>
          </div>

          <div className="flex gap-2">
            {canViewAnalytics && (
              <button
                onClick={() => setShowAnalytics(true)}
                onMouseEnter={preloadAnalytics}
                onFocus={preloadAnalytics}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-100 dark:hover:bg-cyan-900/40 hover:shadow-md transition-all duration-200"
                title="Análise Geral"
              >
                <TrendingUp size={20} />
              </button>
            )}

            <button
              onClick={toggleTheme}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-md transition-all duration-200"
              title="Alternar Tema"
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <button
              onClick={() => navigate('/history')}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-md transition-all duration-200"
              title="Histórico"
            >
              <Calendar size={20} />
            </button>

            {role === 'admin' ? (
              <button
                onClick={() => navigate('/settings')}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-md transition-all duration-200"
                title="Configurações"
              >
                <Settings size={20} />
              </button>
            ) : (
              <button
                onClick={signOut}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-100 hover:shadow-md transition-all duration-200"
                title="Sair"
              >
                <LogOut size={20} />
              </button>
            )}

            {role === 'admin' && (
              <button
                onClick={() => navigate('/team')}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-md transition-all duration-200"
                title="Equipe"
              >
                <Users size={20} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Stats */}
      <section className="max-w-6xl mx-auto px-4 pt-6 mb-6">
        <div className="relative overflow-hidden rounded-3xl border border-cyan-300/60 dark:border-cyan-500/25 bg-gradient-to-br from-[#F4F9FC] via-[#E8F3FA] to-[#F4F9FC] dark:from-slate-900 dark:via-[#0d2236] dark:to-slate-900 shadow-lg shadow-slate-900/5 dark:shadow-2xl dark:shadow-cyan-950/40 transition-colors duration-300">
          {/* Top Vibrant Accent Bar */}
          <div className="h-1 w-full bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400" />

          {/* Subtle Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-cyan-400/15 dark:bg-cyan-400/10 blur-3xl"
          />

          <div className="relative p-6 sm:p-7">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5">
              <div>
                <h2 className="text-xs font-bold text-cyan-800 dark:text-cyan-300/90 uppercase tracking-widest mb-2">
                  Total Geral · {overview.latestDateLabel || '--/--'}
                </h2>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-5xl sm:text-6xl font-extrabold tracking-tight tabular-nums bg-gradient-to-r from-slate-900 via-cyan-900 to-cyan-700 dark:from-white dark:via-cyan-100 dark:to-cyan-300 bg-clip-text text-transparent leading-none">
                    {overview.totalPeople.toLocaleString('pt-BR')}
                  </span>
                  <span className="text-base font-semibold text-slate-500 dark:text-slate-300">
                    pessoas
                  </span>

                  {overview.growthPercent !== null && overview.previousDateLabel && (
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border tabular-nums ${
                        overview.growthPercent >= 0
                          ? 'bg-emerald-100/90 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-400/30'
                          : 'bg-red-100/90 dark:bg-red-500/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-400/30'
                      }`}
                    >
                      {overview.growthPercent >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                      {overview.growthPercent >= 0 ? '+' : ''}
                      {overview.growthPercent}% vs {overview.previousDateLabel}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto sm:justify-end">
                {canCopyWhatsApp && (
                  <button
                    type="button"
                    onClick={handleCopyWhatsApp}
                    className={`rounded-xl px-5 py-3 text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors transition-transform active:scale-95 w-full sm:w-auto ${
                      copiedSummary
                        ? 'bg-emerald-700 dark:bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 dark:shadow-emerald-500/25'
                    }`}
                  >
                    {copiedSummary ? <Check size={16} strokeWidth={2.5} /> : <Copy size={16} strokeWidth={2.5} />}
                    {copiedSummary ? 'RESUMO COPIADO!' : 'COPIAR WHATSAPP'}
                  </button>
                )}

                {canViewAnalytics && (
                  <button
                    type="button"
                    onClick={() => setShowAnalytics(true)}
                    onMouseEnter={preloadAnalytics}
                    onFocus={preloadAnalytics}
                    className="hidden md:inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold uppercase tracking-wider bg-cyan-100/80 hover:bg-cyan-200/80 dark:bg-white/10 dark:hover:bg-white/15 text-cyan-900 dark:text-cyan-100 border border-cyan-200 dark:border-white/15 transition-colors"
                  >
                    <TrendingUp size={16} />
                    VER ANÁLISE DETALHADA
                  </button>
                )}
              </div>
            </div>

            {overview.totalPeople > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 mt-6 border-t border-slate-200/80 dark:border-white/10">
                {[
                  { label: 'Adultos', value: overview.adults, bar: 'bg-cyan-400', text: 'text-slate-900 dark:text-white' },
                  { label: 'INA KIDS', value: overview.inaKids, bar: 'bg-pink-400', text: 'text-pink-600 dark:text-pink-300' },
                  { label: 'Visitas', value: overview.visitors, bar: 'bg-amber-400', text: 'text-amber-600 dark:text-amber-300' },
                  { label: 'Voluntários', value: overview.volunteers, bar: 'bg-emerald-400', text: 'text-emerald-600 dark:text-emerald-300' },
                ].map((metric) => (
                  <div key={metric.label} className="flex items-center gap-3">
                    <span className={`w-1 h-9 rounded-full shrink-0 ${metric.bar}`} />
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {metric.label}
                      </div>
                      <div className={`text-2xl font-extrabold tabular-nums leading-tight ${metric.text}`}>
                        {metric.value.toLocaleString('pt-BR')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Admin Pending Campuses Panel */}
      {role === 'admin' && latestDate && campuses.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 mb-5">
          {submissionStatus.pending.length > 0 ? (
            <div className="bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    Pendências de {overview.latestDateLabel} ({submissionStatus.submitted.length}/{campuses.length} campus enviados)
                  </p>
                  <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                    Toque em um campus pendente para lançar agora:
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {submissionStatus.pending.map(campus => (
                  <button
                    key={campus.id}
                    type="button"
                    onClick={() => navigate(`/report/new?campusId=${campus.id}&date=${latestDate}`)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
                  >
                    + {campus.name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Todos os {campuses.length} campus já lançaram os cultos de {overview.latestDateLabel}.</span>
            </div>
          )}
        </div>
      )}

      {/* Campus List */}
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
          {visibleCampuses.map(campus => {
            const summary = getLastReportSummary(campus.id);
            const accentColor = getCampusColorBg(campus.name);

            const formatName = (name: string) => {
              if (name.toLowerCase().includes('campus')) {
                return { line1: 'INA CAMPUS', line2: name.replace(/ina campus/i, '').trim() };
              }
              return { line1: 'INA', line2: name.replace(/ina/i, '').trim() };
            };
            const { line1, line2 } = formatName(campus.name);

            return (
              <Card
                key={campus.id}
                accentColor={accentColor}
                interactive
                className="relative overflow-hidden"
                noPadding={false}
              >
                <div onClick={() => navigate(`/campus/${campus.id}`)}>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="text-xs font-bold text-text-muted dark:text-slate-400 mb-1">{line1}</div>
                      <div className="text-2xl font-bold text-text-main dark:text-gray-100 leading-none uppercase">{line2}</div>
                    </div>
                  </div>

                  {summary ? (
                    <div className="bg-gray-50 dark:bg-slate-700/50 rounded-lg p-3 flex items-center justify-between">
                      <div className="text-xs font-medium text-text-muted dark:text-slate-400">
                        Último Culto <span className="font-bold text-slate-600 dark:text-slate-300">{summary.date}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-text-main dark:text-white">
                        <Users size={16} className={`${accentColor.replace('bg-', 'text-')}`} />
                        <span className="font-bold text-lg tabular-nums">{summary.total.toLocaleString('pt-BR')}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 dark:bg-slate-700/50 rounded-lg p-3 text-center text-xs text-text-muted italic">
                      Sem dados recentes
                    </div>
                  )}

                  <div className="absolute top-2 right-2 opacity-5 dark:opacity-10 scale-150 rotate-12 transition-transform group-hover:rotate-0 group-hover:scale-125 duration-500 text-black dark:text-white">
                    <Users size={64} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* FAB */}
      {(role === 'admin' || role === 'campus_leader') && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={() => navigate('/report/new')}
            className="w-14 h-14 bg-cta hover:bg-cta-hover text-white rounded-2xl shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center group"
          >
            <Plus size={28} className="transition-transform group-hover:rotate-90" />
          </button>
        </div>
      )}
    </div>
  );
};