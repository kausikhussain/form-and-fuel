'use client';

import { useEffect, useRef, useState } from 'react';
import { CARS } from '@/data/cars';
import { baylineEngine } from '@/engine/engineCore';
import { FinaleScene } from '@/engine/scenes/FinaleScene';
import { baylineAudio } from '@/lib/audio';
import { scrollDirector } from '@/lib/scrollDirector';
import { setState, subscribeSelector } from '@/state/store';
import type { CarId } from '@/types/bayline';
import './FinaleSection.css';

export function FinaleSection() {
  const paneRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<FinaleScene | null>(null);
  const [down, setDown] = useState(0);
  const [carId, setCarId] = useState<CarId>('gt2');

  useEffect(() => {
    const sc = new FinaleScene((spd) => baylineAudio.playLetterKnock(spd));
    sc.element = paneRef.current;
    sceneRef.current = sc;
    baylineEngine.registerPane(sc);

    const unsub = subscribeSelector(
      (s) => ({ d: s.lettersDown, c: s.finaleCarId }),
      (v) => {
        setDown(v.d);
        setCarId(v.c);
      },
      (a, b) => a.d === b.d && a.c === b.c
    );
    return () => {
      unsub();
      baylineEngine.unregisterPane('the-end');
    };
  }, []);

  const handleStageClick = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    sceneRef.current?.handleFloorClick(nx, ny);
    baylineAudio.playPassBy(0.35);
  };

  return (
    <footer
      id="the-end"
      data-ground="dark"
      className="finale-section"
      aria-label="Interactive BAYLINE physics finale and credits"
    >
      <div
        ref={paneRef}
        className="finale-canvas-pane"
        tabIndex={0}
        role="application"
        aria-label="Interactive 3D BAYLINE letter physics arena. Click, tap floor, or press Enter or arrow keys to steer."
        onPointerDown={handleStageClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            sceneRef.current?.drivePresetTarget(0, -1.2);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            sceneRef.current?.drivePresetTarget(-5.0, -1.2);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            sceneRef.current?.drivePresetTarget(5.0, -1.2);
          }
        }}
      />

      <span className="finale-hint">Click, tap floor, or use Enter / arrows to drive the car</span>

      <div className="finale-footer">
        <div className="finale-top-bar">
          <div className="finale-count display-wide tabular" aria-live="polite">
            {down} of 7 down
          </div>

          <div className="finale-btns">
            <button
              type="button"
              className="btn-outline"
              onClick={() => sceneRef.current?.standLettersUp()}
            >
              Stand them up
            </button>
            <button
              type="button"
              className="btn-paper"
              onClick={() => scrollDirector.scrollToY(0, false)}
            >
              Back to the top
            </button>
          </div>
        </div>

        <div className="finale-bottom-grid" id="credits">
          <div>
            <div className="finale-picker-lbl">Pick a car to drive</div>
            <div className="finale-picker-row" role="group" aria-label="Select vehicle to drive">
              {CARS.map((c) => {
                const act = c.id === carId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`finale-car-btn ${act ? 'is-active' : ''}`}
                    style={act ? { borderTopColor: c.raceColor } : undefined}
                    aria-pressed={act}
                    onClick={() => setState({ finaleCarId: c.id })}
                  >
                    <span className="finale-car-model">{c.shortName}</span>
                    <span className="finale-car-credit">{c.maker} · {c.modelStatus === 'LICENSED_GLB' ? 'GLB' : 'Photo'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="finale-disclaimer">
            Bayline is an unofficial design concept made for a portfolio. It is not connected to or
            approved by any car maker. The names and badges belong to the companies that make the
            cars. Figures are those published for each car when new; check with the maker before
            relying on them. 3D vehicle GLBs: Sketchfab creators (CC BY 4.0; BMW M2 G87 Vorsteiner
            &amp; Maserati MC20 are CC BY-NC-SA 4.0). Stunts: Wikimedia Commons. Films: Mixkit. Audio
            stays muted until real licensed engine recordings exist.
          </p>
        </div>
      </div>
    </footer>
  );
}
