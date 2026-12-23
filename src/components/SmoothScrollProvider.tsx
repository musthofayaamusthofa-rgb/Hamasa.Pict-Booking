import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ReactLenis, useLenis, type LenisRef } from 'lenis/react';
import type Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, useGSAP);

let activeLenisInstance: Lenis | null = null;

/**
 * Smoothly scrolls to a target element, selector, or vertical offset using Lenis
 * when active, falling back cleanly to native scrolling.
 */
export function smoothScrollTo(
  target: string | number | HTMLElement,
  options?: { offset?: number; duration?: number; immediate?: boolean }
) {
  if (typeof window === 'undefined') return;
  const lenis = activeLenisInstance;
  if (lenis) {
    lenis.scrollTo(target, {
      offset: options?.offset ?? 0,
      duration: options?.duration ?? 0.9,
      immediate: options?.immediate ?? false,
    });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: options?.immediate ? 'auto' : 'smooth' });
    return;
  }

  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (el) {
    el.scrollIntoView({ behavior: options?.immediate ? 'auto' : 'smooth', block: 'start' });
  }
}

interface SmoothScrollSyncProps {
  isScrollLocked: boolean;
  routeKey: string;
}

const SmoothScrollSync: React.FC<SmoothScrollSyncProps> = ({ isScrollLocked, routeKey }) => {
  const lenis = useLenis(() => {
    ScrollTrigger.update();
  });

  useEffect(() => {
    activeLenisInstance = lenis ?? null;
    return () => {
      if (activeLenisInstance === lenis) {
        activeLenisInstance = null;
      }
    };
  }, [lenis]);

  useEffect(() => {
    if (!lenis) return;
    if (isScrollLocked) {
      lenis.stop();
      const prevBodyOverflow = document.body.style.overflow;
      const prevHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
        lenis.start();
        ScrollTrigger.refresh();
      };
    } else {
      lenis.start();
      ScrollTrigger.refresh();
    }
  }, [lenis, isScrollLocked]);

  useEffect(() => {
    if (!lenis) {
      window.scrollTo(0, 0);
      return;
    }

    lenis.scrollTo(0, { immediate: true, force: true });
    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [lenis, routeKey]);

  return null;
};

interface SmoothScrollProviderProps {
  children: React.ReactNode;
  isScrollLocked?: boolean;
  routeKey?: string;
}

const LENIS_OPTIONS = {
  autoRaf: false,
  lerp: 0.085,
  wheelMultiplier: 0.95,
  smoothWheel: true,
  syncTouch: true,
  syncTouchLerp: 0.085,
  touchInertiaExponent: 1.7,
  touchMultiplier: 1.15,
  allowNestedScroll: true,
  anchors: { offset: -88 },
  stopInertiaOnNavigate: true,
  respectReducedMotion: true,
} as const;

/**
 * Root Lenis smooth scroll provider driven solely by GSAP's ticker
 * so Lenis and GSAP ScrollTrigger stay frame-locked on the same rAF tick.
 */
export const SmoothScrollProvider: React.FC<SmoothScrollProviderProps> = ({
  children,
  isScrollLocked = false,
  routeKey = 'root',
}) => {
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    function update(time: number) {
      lenisRef.current?.lenis?.raf(time * 1000);
    }

    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
    };
  }, []);

  return (
    <ReactLenis root options={LENIS_OPTIONS} ref={lenisRef}>
      <SmoothScrollSync isScrollLocked={isScrollLocked} routeKey={routeKey} />
      {children}
    </ReactLenis>
  );
};
