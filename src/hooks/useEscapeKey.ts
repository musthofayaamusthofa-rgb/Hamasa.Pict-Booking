import { useEffect } from 'react';

/**
 * Menutup modal atau popover saat tombol Escape ditekan (R-26, R-32).
 */
export function useEscapeKey(isActive: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isActive) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, onClose]);
}
