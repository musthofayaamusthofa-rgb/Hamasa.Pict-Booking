import { useEffect, useRef } from 'react';

export interface UseMobileBackButtonOptions {
  isOpen: boolean;
  onClose: () => void;
  id?: string;
  hash?: string;
  enabled?: boolean;
}

interface ModalStackEntry {
  token: string;
  id: string;
  onCloseRef: { current: () => void };
  pushed: boolean;
  closedByBack: boolean;
}

// ============================================================================
// GLOBAL LIFO MODAL STACK FOR HARDWARE BACK BUTTON / SWIPE BACK (PWA SAFE)
// - Kebal terhadap React.StrictMode double-effect invocation (deferred pushState)
// - Hanya menutup 1 modal paling atas saat tombol Back fisik ditekan
// - Mengabaikan popstate yang berasal dari history.back() penutupan tombol UI ('X')
// ============================================================================
const modalStack: ModalStackEntry[] = [];
let globalSeq = 0;
let pendingProgrammaticBacks = 0;
let isGlobalListenerBound = false;

function handleGlobalPopState() {
  // Jika popstate ini dipicu oleh cleanup programmatic window.history.back(), abaikan!
  if (pendingProgrammaticBacks > 0) {
    pendingProgrammaticBacks--;
    return;
  }

  // Ambil hanya 1 modal teratas yang benar-benar sudah mendorong history state
  for (let i = modalStack.length - 1; i >= 0; i--) {
    const entry = modalStack[i];
    if (entry.pushed) {
      modalStack.splice(i, 1);
      entry.pushed = false;
      entry.closedByBack = true;
      entry.onCloseRef.current();
      return;
    }
  }
}

function ensureGlobalListener() {
  if (typeof window === 'undefined' || isGlobalListenerBound) return;
  window.addEventListener('popstate', handleGlobalPopState);
  isGlobalListenerBound = true;
}

/**
 * Custom Hook untuk menangani tombol Back fisik / Swipe Back pada perangkat mobile (PWA Experience).
 *
 * Alur Kerja:
 * 1. Saat isOpen bernilai true, hook mendaftarkan modal ke LIFO stack dan mendorong (pushState)
 *    state secara aman (deferred 0ms agar React.StrictMode tidak memicu false history.back()).
 * 2. Jika user menekan tombol Back di HP (popstate), hanya modal paling atas yang ditutup via onClose().
 * 3. Jika user menutup modal via tombol UI ('X', Batal, Paham), hook memanggil history.back()
 *    hanya jika entry tersebut adalah state history teratas, dan menandainya agar tidak menutup modal lain.
 */
export function useMobileBackButton(
  isOpenOrOptions: boolean | UseMobileBackButtonOptions,
  onCloseArg?: () => void,
  idArg: string = 'modal'
) {
  const options: UseMobileBackButtonOptions =
    typeof isOpenOrOptions === 'boolean'
      ? {
          isOpen: isOpenOrOptions,
          onClose: onCloseArg || (() => {}),
          id: idArg,
          enabled: true,
        }
      : {
          enabled: true,
          id: 'modal',
          ...isOpenOrOptions,
        };

  const { isOpen, onClose, id = 'modal', hash, enabled = true } = options;

  // Menyimpan referensi callback onClose terbaru untuk mencegah stale closures
  const onCloseRef = useRef<() => void>(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (typeof window === 'undefined' || !enabled || !isOpen) return;

    ensureGlobalListener();

    let cancelled = false;
    const token = `${id}-${++globalSeq}-${Date.now()}`;
    const entry: ModalStackEntry = {
      token,
      id,
      onCloseRef,
      pushed: false,
      closedByBack: false,
    };

    // Defer pushState ke macrotask 0ms agar React.StrictMode cleanup sinkron pada mount pertama
    // membatalkan timer sebelum pushState/history.back() sempat terjadi.
    const pushTimer = window.setTimeout(() => {
      if (cancelled) return;

      const stateData = {
        isHamasaModal: true,
        modalId: id,
        modalToken: token,
        timestamp: Date.now(),
      };

      const targetHash = hash ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
      const targetUrl = targetHash
        ? `${window.location.pathname}${window.location.search}${targetHash}`
        : window.location.href;

      try {
        window.history.pushState(stateData, '', targetUrl);
        entry.pushed = true;
        modalStack.push(entry);
      } catch {
        // Fallback aman jika browser membatasi pushState
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(pushTimer);

      const idx = modalStack.indexOf(entry);
      if (idx !== -1) {
        modalStack.splice(idx, 1);
      }

      // Jika modal benar-benar pernah pushState dan ditutup lewat tombol UI (bukan tombol back HP),
      // sinkronkan history browser hanya jika entry ini masih menjadi state paling atas di history.
      if (entry.pushed && !entry.closedByBack) {
        entry.pushed = false;
        const currentState = window.history.state as { modalToken?: string } | null;
        if (currentState && currentState.modalToken === token) {
          pendingProgrammaticBacks++;
          window.history.back();
          // Failsafe jika browser tertentu tidak menembakkan event popstate
          window.setTimeout(() => {
            if (pendingProgrammaticBacks > 0) {
              pendingProgrammaticBacks = Math.max(0, pendingProgrammaticBacks - 1);
            }
          }, 350);
        }
      }
    };
  }, [isOpen, id, hash, enabled]);
}

export default useMobileBackButton;
