import React from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
  inline?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: Readonly<ErrorBoundaryProps>;
  declare setState: (state: Partial<ErrorBoundaryState>) => void;
  state: ErrorBoundaryState = { hasError: false };

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[ErrorBoundary] Erro capturado:', error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  handleReloadApp = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const title = this.props.fallbackTitle ?? 'Ops! Algo não carregou como esperado.';

    const card = (
      <div
        role="alert"
        className="w-full max-w-md rounded-3xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 p-7 text-center shadow-2xl space-y-5"
      >
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <AlertTriangle size={28} />
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
            {title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Isso pode acontecer após uma atualização do aplicativo ou oscilação na internet. Você pode tentar novamente agora ou atualizar o aplicativo.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={this.handleRetry}
            className="flex-1 py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw size={15} />
            Tentar novamente
          </button>
          <button
            type="button"
            onClick={this.handleReloadApp}
            className="flex-1 py-3 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw size={15} />
            Atualizar aplicativo
          </button>
        </div>
      </div>
    );

    if (this.props.inline) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          {card}
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-primary-bg dark:bg-slate-900">
        {card}
      </div>
    );
  }
}
