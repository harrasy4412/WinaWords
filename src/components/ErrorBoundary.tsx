import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan tak terduga pada editor.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('LokalDoc ErrorBoundary:', error, info);
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 p-6 text-slate-900 dark:text-slate-100">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-base font-semibold">Pemulihan LokalDoc</h1>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Aplikasi mengalami gangguan sementara ({this.state.message}). Dokumen Anda aman tersimpan di penyimpanan lokal IndexedDB.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={this.handleRecover}
                className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[#1e40af] text-white text-xs font-medium hover:bg-blue-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Pulihkan Sesi Editor</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Muat Ulang
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
