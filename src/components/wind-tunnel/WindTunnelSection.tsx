'use client';

import { useEffect, useRef, useState } from 'react';
import { CAR_BY_ID, WIND_TUNNEL_ORDER } from '@/data/cars';
import { baylineEngine } from '@/engine/engineCore';
import { WindTunnelScene } from '@/engine/scenes/WindTunnelScene';
import { setState, subscribeSelector } from '@/state/store';
import type { CarId } from '@/types/bayline';
import './WindTunnelSection.css';

export function WindTunnelSection() {
  const paneRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<WindTunnelScene | null>(null);
  const [carId, setCarId] = useState<CarId>('sf90');
  const [pressure, setPressure] = useState(false);

  useEffect(() => {
    const sc = new WindTunnelScene();
    sc.element = paneRef.current;
    sceneRef.current = sc;
    baylineEngine.registerPane(sc);

    const unsub = subscribeSelector(
      (s) => ({ id: s.windTunnelCarId, p: s.showPressure }),
      (v) => {
        setCarId(v.id);
        setPressure(v.p);
      },
      (a, b) => a.id === b.id && a.p === b.p
    );
    return () => {
      unsub();
      baylineEngine.unregisterPane('wind-tunnel');
    };
  }, []);

  const car = CAR_BY_ID[carId];

  return (
    <section
      id="wind-tunnel"
      data-ground="dark"
      className="tunnel-section"
      aria-label="Wind tunnel airflow visualization"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        sceneRef.current?.setPointerY((e.clientY - rect.top) / Math.max(1, rect.height));
      }}
    >
      <div ref={paneRef} className="tunnel-canvas-pane" />

      <div className="tunnel-big-figure tabular" aria-hidden="true">
        {car.aero.displayValue}
      </div>

      <div className="tunnel-footer">
        <div className="tunnel-info">
          <div className="tunnel-aero-label">{car.aero.label}</div>
          <h2 className="tunnel-car-name display-wide">
            {car.fullDisplayLines[0]}
            <br />
            {car.fullDisplayLines[1]}
          </h2>
          <p className="tunnel-caption">{car.aero.caption}</p>
          <p className="tunnel-disclaimer">
            Illustrative airflow visualization — NOT CFD or measured aerodynamic test data. Figures above are the makers&apos; own published specs.
          </p>
        </div>

        <div className="tunnel-controls">
          {pressure && (
            <div className="pressure-legend" aria-label="Illustrative airflow shader scale (not CFD data)">
              <div className="pressure-gradient" />
              <div className="pressure-legend-labels">
                <span>Air pulls</span>
                <span>Illustrative</span>
                <span>Air pushes</span>
              </div>
            </div>
          )}

          <button
            type="button"
            className={`tunnel-pressure-btn ${pressure ? 'is-active' : ''}`}
            aria-pressed={pressure}
            onClick={() => setState({ showPressure: !pressure })}
          >
            {pressure ? 'Hide pressure view' : 'Pressure view (illustration)'}
          </button>

          <div className="tunnel-roster" role="group" aria-label="Wind tunnel cars">
            {WIND_TUNNEL_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                className={`tunnel-car-btn ${carId === id ? 'is-active' : ''}`}
                aria-pressed={carId === id}
                onClick={() => setState({ windTunnelCarId: id })}
              >
                {CAR_BY_ID[id].shortName}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
