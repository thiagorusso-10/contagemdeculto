import React, { useEffect, useState } from 'react';
import { Sparkles, Users, Keyboard, Share2, Zap, X } from 'lucide-react';
import { NeoButton } from './ui/NeoButton';

export const WHATS_NEW_VERSION = '2026-12-v2';
export const WHATS_NEW_STORAGE_KEY = 'ina_whats_new_seen_version';

interface HighlightItem {
  title: string;
  description: string;
  icon: React.ReactNode;
  accentBg: string;
}

const HIGHLIGHTS: HighlightItem[] = [
  {
    title: 'INA KIDS unificado',
    description: 'Crianças e Pré-Adolescentes agora somam em um único campo (INA KIDS), preservando todos os lançamentos anteriores.',
    icon: <Users size={18} className="text-pink-500 dark:text-pink-400" />,
    accentBg: 'bg-pink-50 dark:bg-pink-950/40',
  },
  {
    title: 'Digitação direta em Voluntários',
    description: 'Agora você pode digitar a quantidade direto no teclado (além de usar os botões - e +) e conta com aviso contra culto duplicado.',
    icon: <Keyboard size={18} className="text-emerald-600 dark:text-emerald-400" />,
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/40',
  },
  {
    title: 'Detalhes do culto e Resumo WhatsApp',
    description: 'Toque em qualquer culto para ver observações e voluntários por área, e copie o resumo formatado em 1 clique no painel.',
    icon: <Share2 size={18} className="text-cyan-600 dark:text-cyan-400" />,
    accentBg: 'bg-cyan-50 dark:bg-cyan-950/40',
  },
  {
    title: 'Novo visual e app mais rápido',
    description: 'Painel Total Geral renovado com variação semanal, modo claro mais suave e abertura mais leve no celular.',
    icon: <Zap size={18} className="text-amber-500 dark:text-amber-400" />,
    accentBg: 'bg-amber-50 dark:bg-amber-950/40',
  },
];

function hasSeenCurrentVersion(): boolean {
  try {
    return window.localStorage.getItem(WHATS_NEW_STORAGE_KEY) === WHATS_NEW_VERSION;
  } catch {
    return true;
  }
}

function markVersionAsSeen(): void {
  try {
    window.localStorage.setItem(WHATS_NEW_STORAGE_KEY, WHATS_NEW_VERSION);
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export const WhatsNewModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(() => !hasSeenCurrentVersion());

  const handleDismiss = () => {
    markVersionAsSeen();
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={handleDismiss} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Novidades no aplicativo"
        className="relative w-full max-w-md rounded-3xl overflow-hidden bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 shadow-2xl"
      >
        {/* Top Accent */}
        <div className="h-1.5 w-full bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400" />

        {/* Header */}
        <div className="p-6 pb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-100/90 dark:bg-cyan-500/20 flex items-center justify-center shrink-0">
              <Sparkles size={22} className="text-cyan-700 dark:text-cyan-300" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-text-main dark:text-white leading-tight">
                Novidades no App
              </h2>
              <p className="text-xs font-medium text-text-muted dark:text-slate-400 mt-0.5">
                Melhorias para facilitar a contagem dos cultos
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Fechar novidades"
            onClick={handleDismiss}
            className="p-2 rounded-full bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Highlights List */}
        <div className="px-6 pb-5 max-h-[60vh] overflow-y-auto space-y-3">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900/55 border border-slate-200/80 dark:border-slate-700/70"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${item.accentBg}`}>
                {item.icon}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-text-main dark:text-white leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-text-muted dark:text-slate-400 mt-1 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 px-6 border-t border-slate-200/80 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-900/40">
          <NeoButton
            type="button"
            onClick={handleDismiss}
            className="w-full"
            size="md"
          >
            ENTENDI, VAMOS LÁ!
          </NeoButton>
        </div>
      </div>
    </div>
  );
};
