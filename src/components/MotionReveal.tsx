import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface MotionRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  distance?: 'sm' | 'md';
  as?: 'div' | 'section' | 'article';
}

/**
 * Editorial scroll-reveal wrapper powered by GSAP + ScrollTrigger (useGSAP).
 * Animates GPU-composited transform & opacity only and respects prefers-reduced-motion.
 */
export const MotionReveal: React.FC<MotionRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  distance = 'sm',
  as = 'div',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const yOffset = distance === 'md' ? 32 : 24;

        gsap.fromTo(
          el,
          { opacity: 0, y: yOffset, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.65,
            delay: delayMs > 0 ? delayMs / 1000 : 0,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(el, { opacity: 1, y: 0, scale: 1, clearProps: 'transform,opacity' });
      });

      return () => mm.revert();
    },
    { scope: ref, dependencies: [delayMs, distance] }
  );

  const Component = as;

  return (
    <Component ref={ref as any} className={className}>
      {children}
    </Component>
  );
};
