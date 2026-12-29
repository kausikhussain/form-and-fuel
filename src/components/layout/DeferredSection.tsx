'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import { getState, subscribeSelector } from '@/state/store';
import type { SectionGround, SectionId } from '@/types/bayline';

interface DeferredSectionProps {
  id: SectionId;
  ground: SectionGround;
  minHeight: string;
  order: number;
  label: string;
  asFooter?: boolean;
  loader: () => Promise<ComponentType>;
}

/**
 * Code-splits below-fold sections (and their Three.js / physics dependencies)
 * out of the initial Hero JS bundle while rendering an exact-height semantic
 * landmark (`CLS = 0`) so Header navigation, anchor jumps, and scroll layout
 * operate identically before hydration.
 */
export function DeferredSection({
  id,
  ground,
  minHeight,
  order,
  label,
  asFooter = false,
  loader,
}: DeferredSectionProps) {
  const hostRef = useRef<HTMLElement | null>(null);
  const [Comp, setComp] = useState<ComponentType | null>(null);
  const triggeredRef = useRef(false);

  useEffect(() => {
    let alive = true;
    const triggerLoad = () => {
      if (triggeredRef.current || !alive) return;
      triggeredRef.current = true;
      void loader().then((Resolved) => {
        if (alive) setComp(() => Resolved);
      });
    };

    // 1. Proximity load when scrolling near the section (2000px ahead)
    const el = hostRef.current;
    const io = el
      ? new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              io?.disconnect();
              triggerLoad();
            }
          },
          { rootMargin: '2000px 0px' }
        )
      : null;
    if (io && el) io.observe(el);

    // 2. Immediate load when user clicks a navigation link or scrolls via hash/script
    const onPrefetch = (e: Event) => {
      const targetId = (e as CustomEvent<{ id?: SectionId }>).detail?.id;
      if (!targetId || targetId === id) {
        triggerLoad();
      }
    };
    window.addEventListener('bayline:prefetch-section', onPrefetch);

    // 3. Stage 4 idle staggered warmup strictly AFTER Exterior Hero 3D settles (skip on Data Saver / slow 2g/3g)
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const constrainedNet = Boolean(conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === '3g');
    const scheduleStaggered = () => {
      if (triggeredRef.current || idleTimer || constrainedNet) return;
      const delayMs = 1500 + order * 650;
      idleTimer = setTimeout(() => {
        if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
          (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
            () => triggerLoad(),
            { timeout: 800 }
          );
        } else {
          triggerLoad();
        }
      }, delayMs);
    };

    const s0 = getState();
    if (s0.preloaderDone && s0.loadedCarsCount >= 7) {
      scheduleStaggered();
    }
    const unsub = subscribeSelector(
      (s) => s.preloaderDone && (s.loadedCarsCount >= 7 || s.showroomOpened),
      (ready) => {
        if (ready) scheduleStaggered();
      }
    );

    return () => {
      alive = false;
      io?.disconnect();
      if (idleTimer) clearTimeout(idleTimer);
      window.removeEventListener('bayline:prefetch-section', onPrefetch);
      unsub();
    };
  }, [id, loader, order]);

  if (Comp) {
    return <Comp />;
  }

  const Tag = asFooter ? 'footer' : 'section';
  return (
    <Tag
      id={id}
      ref={hostRef}
      data-ground={ground}
      className="scene-section"
      style={{
        height: minHeight,
        minHeight,
        backgroundColor: ground === 'light' ? 'var(--paper)' : 'var(--night)',
      }}
      aria-label={label}
    />
  );
}
