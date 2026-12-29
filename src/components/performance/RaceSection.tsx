'use client';

import { useEffect, useRef, useState } from 'react';
import { CARS } from '@/data/cars';
import { baylineEngine } from '@/engine/engineCore';
import { RaceScene, type RaceTelemetry } from '@/engine/scenes/RaceScene';
import { baylineAudio } from '@/lib/audio';
import { subscribeSelector } from '@/state/store';
import './RaceSection.css';

const INITIAL_TELEMETRY: RaceTelemetry = {
  phase: 'idle',
  lampsLit: 0,
  clockSec: 0,
  cars: CARS.map((c) => ({ id: c.id, speedKmh: 0, finished: false, rankLabel: '' })),
};

export function RaceSection() {
  const paneRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<RaceScene | null>(null);
  const [tel, setTel] = useState<RaceTelemetry>(INITIAL_TELEMETRY);
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    const sc = new RaceScene(
      (next) => setTel(next),
      (go) => baylineAudio.playStartLamp(go)
    );
    sc.element = paneRef.current;
    sceneRef.current = sc;
    baylineEngine.registerPane(sc);

    const unsub = subscribeSelector((s) => s.webglAvailable, setWebgl);
    return () => {
      unsub();
      baylineEngine.unregisterPane('race');
    };
  }, []);

  return (
    <section
      id="race"
      data-ground="light"
      className="race-section"
      aria-label="0 to 100 acceleration simulation"
    >
      <div ref={paneRef} className="race-canvas-pane">
        {!webgl && <div className="nowebgl-fallback is-light" aria-hidden="true" />}
      </div>

      <div className="race-header">
        <div>
          <h2 className="race-title display-mega">0 to 100</h2>
          <p className="race-sub">
            Seven cars leave together. Each one reaches 100 km/h in the time its maker gives for it.
          </p>
        </div>

        <div className="race-clock-wrap">
          <div className="race-clock tabular" aria-live="polite">
            {tel.clockSec.toFixed(1)}
            <small>s</small>
          </div>
          <div className="race-lamps" role="status" aria-label={`Start lights: ${tel.lampsLit} of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span
                key={n}
                className={`race-lamp ${tel.phase === 'countdown' && tel.lampsLit >= n ? 'is-lit' : ''}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="race-spacer" aria-hidden="true" />

      <div className="race-board-wrap">
        <div className="race-board" role="list" aria-label="Acceleration results">
          {CARS.map((car, idx) => {
            const cTel = tel.cars[idx] ?? INITIAL_TELEMETRY.cars[idx];
            const isFirst = cTel.rankLabel === 'First';
            const fillPct = cTel.finished ? 100 : Math.min(99, cTel.speedKmh);
            return (
              <div key={car.id} className="race-col" role="listitem">
                <div className="race-bar-track">
                  <div
                    className="race-bar-fill"
                    style={{ width: `${fillPct}%`, backgroundColor: car.raceColor }}
                  />
                </div>
                <div className="race-val-row tabular">
                  <span
                    className="race-val"
                    style={{ color: isFirst ? 'var(--accent-blue)' : cTel.finished ? 'var(--ink)' : 'var(--muted-dark)' }}
                  >
                    {cTel.finished ? (
                      <>
                        {car.zeroToHundredSec.toFixed(1)}
                        <small>s</small>
                      </>
                    ) : (
                      <>
                        {cTel.speedKmh}
                        <small>km/h</small>
                      </>
                    )}
                  </span>
                  {cTel.rankLabel && (
                    <span className={`race-rank ${isFirst ? 'is-first' : ''}`}>
                      {cTel.rankLabel}
                    </span>
                  )}
                </div>
                <div className="race-name">
                  <strong>{car.shortName}</strong>
                  <span>{car.maker}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="race-bottom-row">
          <p className="race-footnote">
            Visual interpolation scaled to maker-published 0–100 km/h figures (not a physical race or independent test; methodologies vary by maker).
          </p>
          <button
            type="button"
            className="race-replay-btn"
            onClick={() => sceneRef.current?.startRace()}
          >
            Race again
          </button>
        </div>
      </div>
    </section>
  );
}
