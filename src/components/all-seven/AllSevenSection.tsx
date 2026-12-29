'use client';

import { useEffect, useRef, useState } from 'react';
import { CARS } from '@/data/cars';
import { baylineEngine } from '@/engine/engineCore';
import { AllSevenScene } from '@/engine/scenes/AllSevenScene';
import { scrollDirector } from '@/lib/scrollDirector';
import { setState } from '@/state/store';
import type { CarId } from '@/types/bayline';
import './AllSevenSection.css';

export function AllSevenSection() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<AllSevenScene | null>(null);
  const [isNight, setIsNight] = useState(false);

  useEffect(() => {
    const sc = new AllSevenScene();
    sc.element = paneRef.current;
    sc.trackElement = trackRef.current;
    sceneRef.current = sc;
    baylineEngine.registerPane(sc);

    let nightPrev = false;
    let scrollRaf = 0;
    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        const el = trackRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > window.innerHeight + 100) return;
        const total = Math.max(1, el.offsetHeight - window.innerHeight);
        const prog = Math.max(0, Math.min(1, -r.top / total));
        const nextNight = prog > 0.45;
        if (nextNight !== nightPrev) {
          nightPrev = nextNight;
          setIsNight(nextNight);
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      baylineEngine.unregisterPane('all-seven');
    };
  }, []);

  const jumpToCar = (carId: CarId, idx: number) => {
    setState({ showroomOpened: true, inspectorCarId: carId });
    const showroom = document.getElementById('showroom');
    if (showroom) {
      const scrollable = Math.max(1, showroom.offsetHeight - window.innerHeight);
      scrollDirector.scrollToY(
        showroom.getBoundingClientRect().top + window.scrollY + ((idx + 1) / 8) * scrollable,
        false
      );
    }
  };

  return (
    <section
      id="all-seven"
      ref={trackRef}
      data-ground={isNight ? 'dark' : 'light'}
      className="allseven-track"
      aria-label="All seven cars from above, day to night"
      onPointerMove={(e) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        sceneRef.current?.setMouseParallax(nx, ny);
      }}
    >
      <div className="allseven-sticky">
        <div ref={paneRef} className="allseven-pane" />

        <div className="allseven-labels" role="group" aria-label="Select a car to inspect">
          {CARS.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              className="allseven-car-btn"
              style={{ color: isNight ? '#f3f5f7' : '#525a66' }}
              onClick={() => jumpToCar(c.id, idx)}
            >
              {c.shortName}
            </button>
          ))}
        </div>

        <div className="allseven-bottom">
          <h2
            className="allseven-title display-mega"
            style={{ color: isNight ? '#f3f5f7' : '#0a0c0f' }}
          >
            All seven
          </h2>
          <p
            className="allseven-caption"
            style={{ color: isNight ? 'rgba(243,245,247,0.78)' : '#323842' }}
          >
            Pick a car to walk around it.
          </p>
        </div>
      </div>
    </section>
  );
}
