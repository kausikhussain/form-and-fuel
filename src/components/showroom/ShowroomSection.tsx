'use client';

import { useEffect, useRef, useState } from 'react';
import { RollingCounter } from '@/components/showroom/RollingCounter';
import { CAR_BY_ID, CARS, getCarPaint } from '@/data/cars';
import { baylineEngine } from '@/engine/engineCore';
import { ShowroomScene } from '@/engine/scenes/ShowroomScene';
import { baylineAudio } from '@/lib/audio';
import { scrollDirector } from '@/lib/scrollDirector';
import { getState, setCarPaint, setState, subscribe } from '@/state/store';
import type { CameraViewId, CarId, WallMode } from '@/types/bayline';
import './ShowroomSection.css';

const CAMERA_PRESETS: { id: CameraViewId; label: string }[] = [
  { id: 'three-quarter', label: 'Three quarter' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'rear', label: 'Rear' },
  { id: 'top', label: 'Top' },
];

export function ShowroomSection() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ShowroomScene | null>(null);

  const [loadedCars, setLoadedCars] = useState(0);
  const [opened, setOpened] = useState(false);
  const [openingProg, setOpeningProg] = useState(0);
  const [bayIdx, setBayIdx] = useState(0);
  const [inspectorId, setInspectorId] = useState<CarId | null>(null);
  const [inspectorView, setInspectorView] = useState<CameraViewId>('three-quarter');
  const [wallMode, setWallMode] = useState<WallMode>('match');
  const [headlights, setHeadlights] = useState(true);
  const [paints, setPaints] = useState(getState().paintsByCar);
  const [webgl, setWebgl] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [previewDone, setPreviewDone] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    const sc = new ShowroomScene();
    sc.element = paneRef.current;
    sc.trackElement = trackRef.current;
    sceneRef.current = sc;
    baylineEngine.registerPane(sc);

    const unsub = subscribe(() => {
      const s = getState();
      setLoadedCars((prev) => (prev === s.loadedCarsCount ? prev : s.loadedCarsCount));
      setOpened((prev) => (prev === s.showroomOpened ? prev : s.showroomOpened));
      setOpeningProg((prev) => (prev === s.openingProgress ? prev : s.openingProgress));
      setBayIdx((prev) => (prev === s.activeBayIndex ? prev : s.activeBayIndex));
      setInspectorId((prev) => (prev === s.inspectorCarId ? prev : s.inspectorCarId));
      setInspectorView((prev) => (prev === s.inspectorView ? prev : s.inspectorView));
      setWallMode((prev) => (prev === s.wallMode ? prev : s.wallMode));
      setHeadlights((prev) => (prev === s.headlightsOn ? prev : s.headlightsOn));
      setPaints((prev) => (prev === s.paintsByCar ? prev : s.paintsByCar));
      setWebgl((prev) => (prev === s.webglAvailable ? prev : s.webglAvailable));
    });

    const onKey = (e: KeyboardEvent) => {
      const s = getState();
      if (!s.showroomOpened) return;
      if (s.inspectorCarId) {
        if (e.key === 'Escape') {
          setState({ inspectorCarId: null });
          scrollDirector.resume();
        }
        return;
      }
      if (s.activeSection !== 'showroom') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        const next = Math.min(8, s.activeBayIndex + 1);
        jumpToStop(next);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        const prev = Math.max(0, s.activeBayIndex - 1);
        jumpToStop(prev);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      unsub();
      window.removeEventListener('keydown', onKey);
      baylineEngine.unregisterPane('showroom');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loadedCars < CARS.length) return;
    const t = setTimeout(() => setPreviewDone(true), 320);
    return () => clearTimeout(t);
  }, [loadedCars]);

  const handleOpen = (e?: React.MouseEvent) => {
    const normX = e ? (e.clientX / window.innerWidth) * 2 - 1 : 0;
    baylineAudio.playBladesOpen();
    sceneRef.current?.triggerOpen(normX);
  };

  const handleSkipOpen = () => {
    sceneRef.current?.skipOpen();
  };

  const jumpToStop = (stop: number) => {
    const track = trackRef.current;
    if (!track) return;
    if (!getState().showroomOpened) {
      sceneRef.current?.skipOpen();
    }
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const top = track.getBoundingClientRect().top + window.scrollY;
    scrollDirector.scrollToY(top + (stop / 8) * scrollable, false);
    baylineAudio.playPassBy(0.32);
  };

  const openInspector = (carId: CarId) => {
    setPhotoIdx(0);
    setState({ inspectorCarId: carId, inspectorView: 'three-quarter' });
    sceneRef.current?.setCameraPreset('three-quarter');
    scrollDirector.pause();
  };

  const closeInspector = () => {
    setState({ inspectorCarId: null });
    scrollDirector.resume();
  };

  const stepCar = (delta: number) => {
    if (!inspectorId) return;
    const idx = CARS.findIndex((c) => c.id === inspectorId);
    const nextIdx = (idx + delta + CARS.length) % CARS.length;
    const nextCar = CARS[nextIdx];
    setPhotoIdx(0);
    setState({ inspectorCarId: nextCar.id });
    jumpToStop(nextIdx + 1);
    baylineAudio.playPassBy(0.45);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    swipeStartRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
    if (inspectorId) {
      sceneRef.current?.setInspectorDragging(true);
    }
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    if (inspectorId) {
      sceneRef.current?.adjustOrbit(dx, dy);
    } else if (!opened) {
      sceneRef.current?.adjustHeroDrag(dx, dy);
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const start = swipeStartRef.current;
    if (start && opened && !inspectorId && window.innerWidth <= 859) {
      const totalDx = e.clientX - start.x;
      const totalDy = e.clientY - start.y;
      if (Math.abs(totalDx) > 48 && Math.abs(totalDx) > Math.abs(totalDy) * 1.25) {
        const current = getState().activeBayIndex;
        const nextStop = Math.max(0, Math.min(8, current + (totalDx < 0 ? 1 : -1)));
        jumpToStop(nextStop);
      }
    }
    dragStartRef.current = null;
    swipeStartRef.current = null;
    sceneRef.current?.setInspectorDragging(false);
  };

  const onWheel = (e: React.WheelEvent) => {
    if (inspectorId) {
      e.stopPropagation();
      sceneRef.current?.adjustZoom(e.deltaY);
    }
  };

  const activeBayCar = bayIdx >= 1 && bayIdx <= 7 ? CARS[bayIdx - 1] : null;
  const inspectedCar = inspectorId ? CAR_BY_ID[inspectorId] : null;
  const inspectedPaint = inspectedCar ? getCarPaint(inspectedCar, paints[inspectedCar.id]) : null;
  const isOpening = !opened && openingProg > 0 && openingProg < 1;

  return (
    <section
      id="showroom"
      ref={trackRef}
      data-ground="dark"
      className={`scene-section showroom-track ${opened ? '' : 'is-closed'}`}
      aria-label="BAYLINE Showroom"
    >
      <div className="showroom-sticky">
        <div ref={paneRef} className="scene-pane">
          {webgl && !opened && !isOpening && !previewDone && (
            <picture
              className={`hero-preview-backdrop ${loadedCars >= 7 ? 'is-fading' : ''}`}
              onTransitionEnd={() => {
                if (loadedCars >= 7) setPreviewDone(true);
              }}
              aria-hidden="true"
            >
              <source media="(max-width: 639px)" srcSet="/images/previews/hero-showroom-mobile.webp" />
              <img
                src="/images/previews/hero-showroom-preview.webp"
                alt=""
                fetchPriority="high"
                decoding="async"
                className="hero-preview-img"
              />
            </picture>
          )}
          {!webgl && (
            <div className="nowebgl-fallback">
              <h1 className="display-wide" style={{ fontSize: 'clamp(2.2rem,5vw,4.5rem)' }}>
                The car collection
              </h1>
              <p style={{ maxWidth: '52ch', opacity: 0.78 }}>
                WebGL is unavailable in this browser. Explore the full seven-car specifications below.
              </p>
              <div className="nowebgl-grid">
                {CARS.map((c) => (
                  <div key={c.id} className="nowebgl-card">
                    <div style={{ fontSize: '0.75rem', opacity: 0.6 }}>{c.maker}</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 750 }}>{c.shortName}</div>
                    <div style={{ fontSize: '0.8rem', marginTop: 4 }}>{c.powerDisplay}</div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>{c.zeroToHundredDisplay} 0–100</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Pointer capture surface for drag look-around & orbit */}
        <div
          className="showroom-interact"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          aria-hidden="true"
        />

        {/* Exterior Hero State (01-hero.jpg) */}
        {!opened && !isOpening && (
          <div className="hero-overlay">
            <button
              type="button"
              className="hero-center-open"
              onClick={handleOpen}
            >
              Open
            </button>
            <div className="hero-bottom-row">
              <div className="hero-copy">
                <h1 className="hero-title display-wide">
                  The car
                  <br />
                  collection
                </h1>
                <p className="hero-sub">
                  Go in, walk around every car and pick its colour.
                </p>
              </div>
              <div className="hero-cta-wrap">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleOpen}
                >
                  Open the showroom
                </button>
                <span className="hero-cta-hint">
                  Click the building, or drag to look around
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Skip Opening Control */}
        {isOpening && (
          <div className="opening-skip-bar">
            <button type="button" className="btn-outline" onClick={handleSkipOpen}>
              Skip entrance
            </button>
          </div>
        )}

        {/* Interior Bay Card (03-bay.jpg) */}
        {opened && !inspectorId && activeBayCar && (
          <article
            className={`bay-card ${activeBayCar.bayIndex % 2 === 1 ? 'is-left' : ''}`}
            aria-label={`${activeBayCar.maker} ${activeBayCar.model} ${activeBayCar.variant}`}
          >
            <RollingCounter value={activeBayCar.powerPS} unit="PS" />
            <div className="bay-maker">{activeBayCar.maker}</div>
            <h2 className="bay-model display-wide">{activeBayCar.shortName}</h2>
            <div className="bay-variant">{activeBayCar.variant}</div>
            <p className="bay-desc">{activeBayCar.description}</p>
            <div className="bay-stats tabular">
              <div className="bay-stat">
                <span className="bay-stat-val">{activeBayCar.zeroToHundredDisplay}</span>
                <span className="bay-stat-lbl">0 to 100</span>
              </div>
              <div className="bay-stat">
                <span className="bay-stat-val">{activeBayCar.topSpeedDisplay}</span>
                <span className="bay-stat-lbl">Top speed</span>
              </div>
              <div className="bay-stat">
                <span className="bay-stat-val">{activeBayCar.torqueDisplay}</span>
                <span className="bay-stat-lbl">Torque</span>
              </div>
            </div>
            <div className="bay-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => openInspector(activeBayCar.id)}
              >
                Walk around it
              </button>
            </div>
          </article>
        )}

        {/* Bottom Radio-style Model Dial (02-hall.jpg & 03-bay.jpg) */}
        {opened && !inspectorId && (
          <div className="hall-dial" role="navigation" aria-label="Showroom bay selector">
            <div className="hall-dial-scale">
              <div
                className="hall-dial-needle"
                style={{
                  left: `${Math.max(1, Math.min(99, (bayIdx / 7.5) * 100))}%`,
                }}
              />
            </div>
            <div className="hall-dial-items">
              {CARS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  className={`hall-dial-btn ${bayIdx === idx + 1 ? 'is-active' : ''}`}
                  onClick={() => jumpToStop(idx + 1)}
                >
                  <span className="hall-dial-model">{c.shortName}</span>
                  <span className="hall-dial-maker">{c.maker}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Individual Car Inspector (04-studio.jpg, 05-top-view.jpg, 06-next-car.jpg) */}
        {inspectedCar && inspectedPaint && (
          <div className="inspector-overlay" role="dialog" aria-label={`Inspect ${inspectedCar.fullDisplayLines.join(' ')}`}>
            <button
              type="button"
              className="btn-outline inspector-back"
              onClick={closeInspector}
            >
              ← Back to the hall
            </button>

            {/* Non-WebGL photo fallback only when WebGL is unavailable; live 3D GLBs fill the stage */}
            {(!webgl || inspectedCar.modelStatus !== 'LICENSED_GLB') && (
              <div className="inspector-photo-stage">
                {(() => {
                  const ph = inspectedCar.photos[photoIdx] ?? inspectedCar.photos[0];
                  return ph ? (
                    <>
                      <img
                        src={ph.src}
                        alt={`${inspectedCar.maker} ${inspectedCar.model} ${inspectedCar.variant} — ${ph.label}`}
                        className="inspector-photo-img"
                      />
                      <div className="inspector-photo-caption">
                        <span>
                          <strong>{inspectedCar.generation}</strong> ({inspectedCar.yearRange}) · {ph.label}
                        </span>
                        <span>
                          Photo:{' '}
                          <a href={ph.sourceUrl} target="_blank" rel="noreferrer">
                            {ph.artist}
                          </a>{' '}
                          (
                          <a href={ph.licenseUrl} target="_blank" rel="noreferrer">
                            {ph.license}
                          </a>
                          )
                        </span>
                      </div>
                    </>
                  ) : null;
                })()}
              </div>
            )}

            <div className="inspector-views" role="group" aria-label={webgl && inspectedCar.modelStatus === 'LICENSED_GLB' ? '3D camera views' : 'Verified photograph angles'}>
              {webgl && inspectedCar.modelStatus === 'LICENSED_GLB' ? (
                <>
                  {CAMERA_PRESETS.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      className={`inspector-view-btn ${inspectorView === cam.id ? 'is-active' : ''}`}
                      onClick={() => {
                        setState({ inspectorView: cam.id });
                        sceneRef.current?.setCameraPreset(cam.id);
                      }}
                    >
                      {cam.label}
                    </button>
                  ))}
                  <span className="inspector-view-hint">Drag to turn it</span>
                </>
              ) : (
                inspectedCar.photos.map((ph, idx) => (
                  <button
                    key={ph.src}
                    type="button"
                    className={`inspector-view-btn ${photoIdx === idx ? 'is-active' : ''}`}
                    onClick={() => setPhotoIdx(idx)}
                  >
                    {ph.label}
                  </button>
                ))
              )}
            </div>

            <aside className="inspector-panel">
              <div className="inspector-scroll">
                <div>
                  <h2 className="inspector-title display-wide">
                    {inspectedCar.fullDisplayLines[0]}
                    <br />
                    {inspectedCar.fullDisplayLines[1]}
                  </h2>
                  <p className="inspector-desc" style={{ marginTop: 8 }}>
                    {inspectedCar.description}
                  </p>
                </div>

                <div>
                  <div className="inspector-label-row">
                    <span>
                      Paint <strong>{inspectedPaint.name}</strong>
                    </span>
                    <span style={{ fontSize: '0.68rem', opacity: 0.72 }}>
                      {inspectedPaint.official ? 'OEM finish' : 'Concept swatch'}
                    </span>
                  </div>
                  <div className="paint-row" role="radiogroup" aria-label="Car paint">
                    {inspectedCar.paints.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={inspectedPaint.id === p.id}
                        aria-label={p.name}
                        className={`paint-swatch ${inspectedPaint.id === p.id ? 'is-active' : ''}`}
                        style={{ backgroundColor: p.hex }}
                        onClick={() => setCarPaint(inspectedCar.id, p.id)}
                      />
                    ))}
                  </div>
                  <p style={{ fontSize: '0.68rem', opacity: 0.72, marginTop: 6 }}>
                    Paint updates real 3D clearcoat body panels only; carbon, glass and interior stay intact.
                  </p>
                </div>

                <div>
                  <div className="inspector-label-row">
                    <span>Light wall</span>
                  </div>
                  <div className="wall-mode-row" role="group" aria-label="Light wall mode">
                    {(
                      [
                        ['match', 'To match'],
                        ['white', 'White'],
                        ['stripes', 'Stripes'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        className={`wall-mode-btn ${wallMode === id ? 'is-active' : ''}`}
                        onClick={() => setState({ wallMode: id })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="headlight-row">
                  <span style={{ fontSize: '0.8rem', color: 'rgba(243,245,247,0.78)' }}>
                    Headlights
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={headlights}
                    aria-label="Toggle headlights"
                    className={`toggle-switch ${headlights ? 'is-on' : ''}`}
                    onClick={() => setState({ headlightsOn: !headlights })}
                  >
                    <span className="toggle-knob" />
                  </button>
                </div>

                <dl className="spec-list tabular">
                  <div className="spec-row">
                    <dt className="spec-k">Engine</dt>
                    <dd className="spec-v">{inspectedCar.engine}</dd>
                  </div>
                  <div className="spec-row">
                    <dt className="spec-k">Power</dt>
                    <dd className="spec-v">{inspectedCar.powerDisplay}</dd>
                  </div>
                  <div className="spec-row">
                    <dt className="spec-k">Torque</dt>
                    <dd className="spec-v">{inspectedCar.torqueDisplay}</dd>
                  </div>
                  <div className="spec-row">
                    <dt className="spec-k">0 to 100</dt>
                    <dd className="spec-v">{inspectedCar.zeroToHundredDisplay}</dd>
                  </div>
                  <div className="spec-row">
                    <dt className="spec-k">Top speed</dt>
                    <dd className="spec-v">{inspectedCar.topSpeedDisplay}</dd>
                  </div>
                  <div className="spec-row">
                    <dt className="spec-k">Dimensions</dt>
                    <dd className="spec-v">{inspectedCar.dimensionsMmDisplay}</dd>
                  </div>
                  <div className="spec-row">
                    <dt className="spec-k">Weight</dt>
                    <dd className="spec-v">{inspectedCar.weightDisplay}</dd>
                  </div>
                </dl>

                <p className="inspector-credit">
                  3D model:{' '}
                  <a href={inspectedCar.modelCreditUrl}>
                    {inspectedCar.modelCreditName}
                  </a>
                  . Specs verified:{' '}
                  <a href={inspectedCar.sources[0]?.url} target="_blank" rel="noreferrer">
                    {inspectedCar.sources[0]?.label}
                  </a>
                  .
                </p>
              </div>

              <div className="inspector-footer">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => stepCar(-1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => stepCar(1)}
                >
                  Next car
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
