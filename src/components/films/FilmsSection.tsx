'use client';

import { useEffect, useRef, useState } from 'react';
import { FILMS, FILMS_SHEET_URL } from '@/data/films';
import { baylineAudio } from '@/lib/audio';
import { getState } from '@/state/store';
import './FilmsSection.css';

const CX = 500;
const CY = 500;
const R_OUTER = 445;
const R_INNER = 178;

function polar(r: number, angleDeg: number): [number, number] {
  // 180 deg = left, 90 deg = top, 0 deg = right
  const rad = (angleDeg * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY - r * Math.sin(rad)];
}

function sectorPath(a0: number, a1: number, rIn: number, rOut: number): string {
  const [x1, y1] = polar(rOut, a0);
  const [x2, y2] = polar(rOut, a1);
  const [x3, y3] = polar(rIn, a1);
  const [x4, y4] = polar(rIn, a0);
  const large = Math.abs(a0 - a1) > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${rOut} ${rOut} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 ${large} 0 ${x4} ${y4} Z`;
}

export function FilmsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const sheetVideoRef = useRef<HTMLVideoElement | null>(null);
  const activeVideoRef = useRef<HTMLVideoElement | null>(null);
  const sliceCanvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const largeBtnRef = useRef<HTMLButtonElement | null>(null);

  const [activeIdx, setActiveIdx] = useState(2); // Tunnel default matching 12-films.jpg!
  const [rpmDisplay, setRpmDisplay] = useState(3000);
  const [playing, setPlaying] = useState(true);
  const [largeOpen, setLargeOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [inView, setInView] = useState(false);
  const [approached, setApproached] = useState(false);
  const needleRef = useRef(2);
  const needleVelRef = useRef(0);
  const targetRef = useRef(2);
  const lastScrollStopRef = useRef(-1);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 860);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Scroll-coupled stiff spring needle + sprite-sheet preview thumbnails + Escape key
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && largeOpen) {
        setLargeOpen(false);
        setTimeout(() => largeBtnRef.current?.focus(), 0);
      }
    };
    window.addEventListener('keydown', onKey);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const sec = sectionRef.current;
      if (sec) {
        const r = sec.getBoundingClientRect();
        const vh = window.innerHeight;
        if (r.top < vh && r.bottom > 0) {
          const track = Math.max(1, sec.offsetHeight - vh);
          const prog = Math.max(0, Math.min(1, -r.top / track));
          if (prog > 0.06) {
            const mapped = Math.min(6, Math.max(0, ((prog - 0.06) / 0.88) * 6));
            targetRef.current = mapped;
            const snapped = Math.round(mapped);
            if (snapped !== lastScrollStopRef.current) {
              lastScrollStopRef.current = snapped;
              setActiveIdx(snapped);
            }
          }

          const force = (targetRef.current - needleRef.current) * 62;
          needleVelRef.current = (needleVelRef.current + force * dt) * Math.pow(0.04, dt);
          needleRef.current += needleVelRef.current * dt;
          const rpm = Math.max(1000, Math.min(7000, Math.round((needleRef.current + 1) * 1000)));
          setRpmDisplay((prev) => (prev === rpm ? prev : rpm));
          baylineAudio.setEngineRpm(rpm, getState().activeSection === 'films' && playing);

          // Blit live 2x4 sprite sheet tiles into closed slice canvases (1 running video decoder!)
          const sheet = sheetVideoRef.current;
          if (sheet && sheet.readyState >= 2 && sheet.videoWidth > 0) {
            const tileW = sheet.videoWidth / 2;
            const tileH = sheet.videoHeight / 4;
            for (let i = 0; i < FILMS.length; i++) {
              const cvs = sliceCanvasRefs.current[i];
              if (!cvs) continue;
              const ctx2d = cvs.getContext('2d');
              if (!ctx2d) continue;
              const col = i % 2;
              const row = Math.floor(i / 2);
              ctx2d.drawImage(sheet, col * tileW, row * tileH, tileW, tileH, 0, 0, cvs.width, cvs.height);
            }
          }
        } else {
          baylineAudio.setEngineRpm(0, false);
        }
      }
      if (isFilmsInView) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const secEl = sectionRef.current;
    let isFilmsInView = false;
    const ensureRaf = () => {
      if (!raf && isFilmsInView) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const io = secEl
      ? new IntersectionObserver(
          (entries) => {
            const visible = entries.some((e) => e.isIntersecting);
            isFilmsInView = visible;
            setInView(visible);
            if (visible) {
              setApproached(true);
              ensureRaf();
            } else {
              if (raf) {
                cancelAnimationFrame(raf);
                raf = 0;
              }
              sheetVideoRef.current?.pause();
              activeVideoRef.current?.pause();
              baylineAudio.setEngineRpm(0, false);
            }
          },
          { rootMargin: '280px 0px' }
        )
      : null;
    if (io && secEl) io.observe(secEl);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      window.removeEventListener('keydown', onKey);
      baylineAudio.setEngineRpm(0, false);
    };
  }, [playing, largeOpen]);

  // Keep shared sheet video & active high-res video strictly synchronized (only while in view!)
  useEffect(() => {
    const sheet = sheetVideoRef.current;
    const active = activeVideoRef.current;
    if (inView && playing) {
      sheet?.play().catch(() => {});
      active?.play().catch(() => {});
    } else {
      sheet?.pause();
      active?.pause();
    }
    if (active && sheet && Math.abs(active.currentTime - sheet.currentTime) > 0.35) {
      active.currentTime = sheet.currentTime;
    }
  }, [activeIdx, playing, inView]);

  const selectFilm = (idx: number) => {
    setActiveIdx(idx);
    targetRef.current = idx;
    baylineAudio.playPassBy(0.3);
  };

  // Compute fan-shaped slice angular spans (open film opens wide, neighbours narrow!)
  const weights = FILMS.map((_, i) => (i === activeIdx ? 3.2 : Math.abs(i - activeIdx) === 1 ? 1.15 : 0.72));
  const totalW = weights.reduce((a, b) => a + b, 0);
  const startDeg = 186;
  const endDeg = -6;
  const totalSpan = startDeg - endDeg;
  const slices: { a0: number; a1: number; mid: number }[] = [];
  let cursor = startDeg;
  for (let i = 0; i < FILMS.length; i++) {
    const span = (weights[i] / totalW) * totalSpan;
    slices.push({ a0: cursor, a1: cursor - span, mid: cursor - span * 0.5 });
    cursor -= span;
  }

  const activeFilm = FILMS[activeIdx];
  const needleAngle = slices[activeIdx].mid;
  const [nx1, ny1] = polar(R_INNER + 4, needleAngle);
  const [nx2, ny2] = polar(R_INNER - 34, needleAngle);
  const [tx1, ty1] = polar(R_OUTER + 4, needleAngle);
  const [tx2, ty2] = polar(R_OUTER + 28, needleAngle);

  return (
    <section
      id="films"
      ref={sectionRef}
      data-ground="dark"
      className="films-section"
      aria-label="Idle to redline film showcase"
    >
      <div className="films-sticky">
        {/* Hidden shared 2x4 sprite sheet video — ensures at most 2 active videos run */}
        <video
          ref={sheetVideoRef}
          src={approached ? FILMS_SHEET_URL : undefined}
          muted
          loop
          playsInline
          preload={approached ? 'metadata' : 'none'}
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        />

        <div className="films-top">
          <div>
            <div className="films-kicker">Idle to redline</div>
            <h2 className="films-title display-wide">{activeFilm.title}</h2>
            <p className="films-caption">{activeFilm.caption}</p>
          </div>

          <div className="films-credit">
            Film from{' '}
            <a href={activeFilm.sourceUrl} target="_blank" rel="noreferrer">
              {activeFilm.source}
            </a>
            <br />
            <a href={activeFilm.licenseUrl} target="_blank" rel="noreferrer">
              {activeFilm.license}
            </a>
          </div>
        </div>

        <div
          className="films-dial-stage"
          onPointerDown={(e) => {
            swipeStartRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            const st = swipeStartRef.current;
            swipeStartRef.current = null;
            if (!st) return;
            const dx = e.clientX - st.x;
            const dy = e.clientY - st.y;
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
              const next = Math.max(0, Math.min(FILMS.length - 1, activeIdx + (dx < 0 ? 1 : -1)));
              selectFilm(next);
            }
          }}
        >
        <svg
          className="films-arc-svg"
          viewBox="0 0 1000 505"
          role="group"
          aria-label="Rev counter film selector"
        >
          <defs>
            {FILMS.map((f, i) => (
              <clipPath key={f.id} id={`slice-clip-${i}`}>
                <path d={sectorPath(slices[i].a0, slices[i].a1, R_INNER, R_OUTER)} />
              </clipPath>
            ))}
          </defs>

          {/* Scale tick marks around outer arc, red near redline (6-7) */}
          {Array.from({ length: 65 }).map((_, ti) => {
            const ang = 186 - (ti / 64) * 192;
            const isMajor = ti % 8 === 0;
            const isRed = ti >= 50;
            const [p1x, p1y] = polar(R_OUTER + 10, ang);
            const [p2x, p2y] = polar(R_OUTER + (isMajor ? 28 : 19), ang);
            return (
              <line
                key={ti}
                x1={p1x}
                y1={p1y}
                x2={p2x}
                y2={p2y}
                stroke={isRed ? '#d93829' : 'rgba(243,245,247,0.45)'}
                strokeWidth={isMajor ? 2.5 : 1.2}
              />
            );
          })}

          {/* Fan slices: closed slices display crisp posters; active slice streams real MP4 video */}
          {FILMS.map((film, i) => {
            const sl = slices[i];
            const isAct = i === activeIdx;
            const [lx, ly] = polar(R_OUTER - 34, sl.mid);
            return (
              <g
                key={film.id}
                className="films-slice-btn"
                onClick={() => selectFilm(i)}
                role="button"
                tabIndex={0}
                aria-label={`Film ${i + 1}: ${film.title}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectFilm(i);
                  }
                }}
              >
                <g clipPath={`url(#slice-clip-${i})`}>
                  <image
                    href={film.poster}
                    x="40"
                    y="40"
                    width="920"
                    height="465"
                    preserveAspectRatio="xMidYMid slice"
                    opacity={isAct ? 1 : 0.42}
                  />
                  {!isAct && (
                    <foreignObject x="40" y="40" width="920" height="465">
                      <canvas
                        ref={(el) => {
                          sliceCanvasRefs.current[i] = el;
                        }}
                        width={320}
                        height={180}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          opacity: 0.48,
                        }}
                      />
                    </foreignObject>
                  )}
                  {isAct && (
                    <foreignObject x="40" y="40" width="920" height="465">
                      <video
                        ref={activeVideoRef}
                        src={approached ? (isMobile ? film.sd : film.hd) : undefined}
                        poster={film.poster}
                        muted
                        loop
                        playsInline
                        preload={approached ? 'metadata' : 'none'}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          opacity: 0.92,
                        }}
                      />
                    </foreignObject>
                  )}
                </g>

                <path
                  d={sectorPath(sl.a0, sl.a1, R_INNER, R_OUTER)}
                  fill={isAct ? 'rgba(0,0,0,0.08)' : 'rgba(5,7,10,0.48)'}
                  stroke={isAct ? 'rgba(243,245,247,0.72)' : 'rgba(243,245,247,0.18)'}
                  strokeWidth={isAct ? 2 : 1}
                />

                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={i === 6 ? '#d9483b' : isAct ? '#ffffff' : 'rgba(243,245,247,0.78)'}
                  fontSize={isAct ? 36 : 22}
                  fontWeight="800"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {i + 1}
                </text>
              </g>
            );
          })}

          {/* Crisp red rev needle indicator */}
          <line x1={nx1} y1={ny1} x2={nx2} y2={ny2} stroke="#ff5b3e" strokeWidth="4" />
          <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} stroke="#ff5b3e" strokeWidth="4" />
        </svg>

        <div className="films-center-hub">
          <div className="films-rpm-num tabular">{rpmDisplay.toLocaleString()}</div>
          <div className="films-rpm-unit">r/min</div>
          <div className="films-hub-btns">
            <button
              ref={largeBtnRef}
              type="button"
              className="btn-paper"
              onClick={() => setLargeOpen(true)}
            >
              Watch it large
            </button>
            <button
              type="button"
              className="films-pause-btn"
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? 'Pause' : 'Play'}
            </button>
          </div>
        </div>
      </div>
      </div>

      {largeOpen && (
        <div
          className="film-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`Watching ${activeFilm.title}`}
        >
          <video
            src={isMobile ? activeFilm.sd : activeFilm.hd}
            poster={activeFilm.poster}
            controls
            autoPlay
            loop
            muted
            playsInline
          />
          <div className="film-modal-bar">
            <div>
              <strong>{activeFilm.title}</strong> — <span style={{ opacity: 0.72 }}>{activeFilm.caption}</span>
            </div>
            <button
              type="button"
              className="btn-paper"
              onClick={() => {
                setLargeOpen(false);
                setTimeout(() => largeBtnRef.current?.focus(), 0);
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
