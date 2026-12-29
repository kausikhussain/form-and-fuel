'use client';

import { useEffect, useRef } from 'react';
import { DeferredSection } from '@/components/layout/DeferredSection';
import { Preloader } from '@/components/layout/Preloader';
import { Header } from '@/components/navigation/Header';
import { ShowroomSection } from '@/components/showroom/ShowroomSection';
import { baylineEngine } from '@/engine/engineCore';
import { scrollDirector } from '@/lib/scrollDirector';
import { setState } from '@/state/store';

const loadRace = () => import('@/components/performance/RaceSection').then((m) => m.RaceSection);
const loadWindTunnel = () => import('@/components/wind-tunnel/WindTunnelSection').then((m) => m.WindTunnelSection);
const loadStunts = () => import('@/components/stunts/StuntsSection').then((m) => m.StuntsSection);
const loadFilms = () => import('@/components/films/FilmsSection').then((m) => m.FilmsSection);
const loadAllSeven = () => import('@/components/all-seven/AllSevenSection').then((m) => m.AllSevenSection);
const loadBooking = () => import('@/components/booking/BookingSection').then((m) => m.BookingSection);
const loadFinale = () => import('@/components/finale/FinaleSection').then((m) => m.FinaleSection);

export function BaylineApp() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setState({ reducedMotion: reduced });

    // Yield one frame so initial DOM + hero preview paint FCP before synchronous WebGL/PMREM compilation
    let cancelled = false;
    let timerId = 0;
    const rafId = requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        scrollDirector.init(reduced);
        if (canvasRef.current) {
          const ok = baylineEngine.init(canvasRef.current, reduced);
          setState({ webglAvailable: ok });
        }
      }, 0);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      scrollDirector.destroy();
      baylineEngine.destroy();
    };
  }, []);

  return (
    <>
      <div className="bayline-canvas-wrap" aria-hidden="true">
        <canvas ref={canvasRef} className="bayline-canvas" />
      </div>

      <Preloader />
      <Header />

      <main id="main-content" className="bayline-main">
        <ShowroomSection />
        <DeferredSection
          id="race"
          ground="light"
          minHeight="100svh"
          order={0}
          label="0 to 100 acceleration simulation"
          loader={loadRace}
        />
        <DeferredSection
          id="wind-tunnel"
          ground="dark"
          minHeight="100svh"
          order={1}
          label="Wind tunnel airflow visualization"
          loader={loadWindTunnel}
        />
        <DeferredSection
          id="stunts"
          ground="dark"
          minHeight="100svh"
          order={2}
          label="Sideways stunt photography gallery"
          loader={loadStunts}
        />
        <DeferredSection
          id="films"
          ground="dark"
          minHeight="220svh"
          order={3}
          label="Idle to redline film showcase"
          loader={loadFilms}
        />
        <DeferredSection
          id="all-seven"
          ground="light"
          minHeight="240vh"
          order={4}
          label="All seven cars from above, day to night"
          loader={loadAllSeven}
        />
        <DeferredSection
          id="book"
          ground="dark"
          minHeight="100svh"
          order={5}
          label="Take one out booking experience"
          loader={loadBooking}
        />
        <DeferredSection
          id="the-end"
          ground="dark"
          minHeight="100svh"
          order={6}
          asFooter
          label="Interactive BAYLINE physics finale and credits"
          loader={loadFinale}
        />
      </main>
    </>
  );
}
