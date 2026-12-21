import React, { useEffect, useRef, useState } from 'react';

interface MotionRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  distance?: 'sm' | 'md';
  as?: 'div' | 'section' | 'article';
}

/**
 * Editorial scroll-reveal wrapper using GPU-composited transform & opacity only.
 * Follows Emil Kowalski motion tokens (--ease-out) and respects prefers-reduced-motion.
 */
export const MotionReveal: React.FC<MotionRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  distance = 'sm',
  as = 'div',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (isVisible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isVisible]);

  const Component = as;
  const hiddenClass =
    distance === 'md' ? 'motion-reveal-hidden-md' : 'motion-reveal-hidden';

  return (
    <Component
      ref={ref as any}
      className={`motion-reveal ${isVisible ? 'motion-reveal-visible' : hiddenClass} ${className}`}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </Component>
  );
};
