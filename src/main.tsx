import React, { StrictMode, Component, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import 'lenis/dist/lenis.css';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class GlobalErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: Readonly<ErrorBoundaryProps>;
  state: ErrorBoundaryState = { hasError: false, error: null };

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled Application Error caught by GlobalErrorBoundary:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    try {
      localStorage.removeItem('hamasapict_expanded_service');
    } catch {}
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FDFBF7] text-[#3A3A3A] font-sans flex flex-col items-center justify-center p-4 selection:bg-[#465B45] selection:text-white">
          <div className="w-full max-w-md bg-white border border-[#E5D9D1] rounded-2xl p-6 sm:p-8 shadow-sm text-center space-y-5 animate-modal-panel">
            <div className="space-y-2">
              <img
                src="/images/hamasa-logo-official.png"
                alt="Hamasa.Pict"
                width={140}
                height={62}
                className="h-9 w-auto mx-auto object-contain"
              />
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#2A2A2A]">
                Terjadi Kendala Tampilan
              </h1>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Halaman mengalami kesalahan teknis saat memproses interaksi. Data reservasi Anda tetap aman.
              </p>
            </div>

            {this.state.error && (
              <div className="bg-[#FAF6F2] border border-[#E5D9D1] rounded-xl p-3 text-left">
                <p className="text-xs text-[#991B1B] font-semibold break-all">
                  {this.state.error.message || String(this.state.error)}
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#2A2A2A] text-white hover:bg-[#1E1E1E] font-sans font-bold text-xs tracking-wide motion-press"
              >
                Muat Ulang
              </button>
              <button
                type="button"
                onClick={this.handleReset}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F2E9E4] text-[#3A3A3A] hover:bg-[#E5D9D1] border border-[#E5D9D1] font-sans font-bold text-xs tracking-wide motion-press"
              >
                Kembali ke Awal
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Global fallback untuk gambar baru yang baru saja diupload dari Dashboard Cloud (selama Vercel masih build ~30-45 detik)
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const RAW_GH_IMG_BASE =
    'https://raw.githubusercontent.com/musthofayaamusthofa-rgb/Hamasa.Pict-Booking/main/public';
  document.addEventListener(
    'error',
    (event) => {
      const target = event.target as HTMLImageElement | null;
      if (!target || target.tagName !== 'IMG') return;
      if (target.dataset.ghFallbackTried === '1') return;
      const rawSrc = target.getAttribute('src') || '';
      if (rawSrc.startsWith('/images/')) {
        target.dataset.ghFallbackTried = '1';
        target.src = `${RAW_GH_IMG_BASE}${rawSrc}`;
      }
    },
    true
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GlobalErrorBoundary>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </GlobalErrorBoundary>
  </StrictMode>,
);
