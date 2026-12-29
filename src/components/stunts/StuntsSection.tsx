'use client';

import { useEffect, useRef, useState } from 'react';
import { STUNT_CARDS } from '@/data/stunts';
import { baylineAudio } from '@/lib/audio';
import { getState } from '@/state/store';
import './StuntsSection.css';

const COUNT = STUNT_CARDS.length;

function wrapDiff(idx: number, pos: number): number {
  let d = idx - pos;
  while (d > COUNT / 2) d -= COUNT;
  while (d < -COUNT / 2) d += COUNT;
  return d;
}

export function StuntsSection() {
  const [pos, setPos] = useState(0); // continuous carousel index
  const [vel, setVel] = useState(0);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const posRef = useRef(0);
  const velRef = useRef(0);
  const targetRef = useRef(0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const lastOpenBtnRef = useRef<HTMLButtonElement | null>(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 860);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    let last = performance.now();
    let inView = false;
    let lastPos = -999;
    let lastVel = -999;
    const secEl = document.getElementById('stunts');

    const schedule = () => {
      if (!rafRef.current && inView) {
        last = performance.now();
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      rafRef.current = 0;
      if (!inView) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let settled = false;
      if (!draggingRef.current) {
        if (Math.abs(velRef.current) > 0.01) {
          posRef.current += velRef.current * dt;
          velRef.current *= Math.pow(0.08, dt);
          targetRef.current = Math.round(posRef.current);
        } else {
          const diff = targetRef.current - posRef.current;
          if (Math.abs(diff) <= 0.0012 && Math.abs(velRef.current) <= 0.005) {
            posRef.current = targetRef.current;
            velRef.current = 0;
            settled = true;
          } else {
            posRef.current += diff * Math.min(1, dt * 7);
            velRef.current = diff * 2.2;
          }
        }
        if (
          Math.abs(posRef.current - lastPos) > 0.0005 ||
          Math.abs(velRef.current - lastVel) > 0.002 ||
          settled
        ) {
          lastPos = posRef.current;
          lastVel = velRef.current;
          setPos(posRef.current);
          setVel(velRef.current);
        }
      }
      if (!settled || draggingRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const io = secEl
      ? new IntersectionObserver(
          (entries) => {
            inView = entries.some((e) => e.isIntersecting);
            if (inView) schedule();
          },
          { rootMargin: '250px 0px' }
        )
      : null;
    if (io && secEl) io.observe(secEl);

    const onWake = () => schedule();
    secEl?.addEventListener('pointerdown', onWake, { passive: true });
    secEl?.addEventListener('click', onWake, { passive: true });
    secEl?.addEventListener('wheel', onWake, { passive: true });
    secEl?.addEventListener('keydown', onWake);
    window.addEventListener('pointerup', onWake, { passive: true });

    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      io?.disconnect();
      secEl?.removeEventListener('pointerdown', onWake);
      secEl?.removeEventListener('click', onWake);
      secEl?.removeEventListener('wheel', onWake);
      secEl?.removeEventListener('keydown', onWake);
      window.removeEventListener('pointerup', onWake);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (openIdx === null) return;
      if (e.key === 'Escape') {
        setOpenIdx(null);
        setTimeout(() => lastOpenBtnRef.current?.focus(), 20);
      } else if (e.key === 'ArrowRight') {
        setOpenIdx((i) => (i === null ? null : (i + 1) % COUNT));
      } else if (e.key === 'ArrowLeft') {
        setOpenIdx((i) => (i === null ? null : (i - 1 + COUNT) % COUNT));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openIdx]);

  const stepCard = (delta: number) => {
    targetRef.current += delta;
    velRef.current = delta * 1.4;
    baylineAudio.playTyreScrub(0.42);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    draggingRef.current = true;
    lastXRef.current = e.clientX;
    velRef.current = 0;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    const dIdx = -dx / (isMobile ? 260 : 380);
    posRef.current += dIdx;
    targetRef.current = Math.round(posRef.current);
    velRef.current = dIdx * 24;
    setPos(posRef.current);
    setVel(velRef.current);
  };

  const onPointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (Math.abs(velRef.current) > 1.8) {
      baylineAudio.playTyreScrub(Math.min(1, Math.abs(velRef.current) * 0.16));
    }
    targetRef.current = Math.round(posRef.current + velRef.current * 0.25);
  };

  const centerIndex = ((Math.round(pos) % COUNT) + COUNT) % COUNT;
  const centerCard = STUNT_CARDS[centerIndex];
  const openCard = openIdx !== null ? STUNT_CARDS[openIdx] : null;
  const reduced = getState().reducedMotion;

  return (
    <section
      id="stunts"
      data-ground="dark"
      className="stunts-section"
      style={{
        // Blend violet base with the dominant hue of the centered photograph
        backgroundColor: centerIndex === 0 ? '#44306b' : centerCard.ambient,
      }}
      aria-label="Sideways stunt photography gallery"
    >
      <div className="stunts-top">
        <h2 className="stunts-title display-mega">Sideways</h2>

        <div className="stunts-right-info">
          <p>
            Fourteen photos on a bend that never ends.
            <br />
            Throw them and they slide like the cars on them.
          </p>
          <div className="stunts-controls-row">
            <span className="stunts-drag-hint">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="2.2" />
                <line x1="12" y1="3" x2="12" y2="9.8" />
                <line x1="4.4" y1="16.4" x2="10" y2="13.2" />
                <line x1="19.6" y1="16.4" x2="14" y2="13.2" />
              </svg>
              Drag to drive
            </span>
            <button
              type="button"
              className="stunts-arrow"
              aria-label="Previous photo"
              onClick={() => stepCard(-1)}
            >
              ←
            </button>
            <button
              type="button"
              className="stunts-arrow"
              aria-label="Next photo"
              onClick={() => stepCard(1)}
            >
              →
            </button>
          </div>
        </div>
      </div>

      {/* Endless curved road photo cards */}
      <div
        className="stunts-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {STUNT_CARDS.map((card, i) => {
          const d = wrapDiff(i, pos);
          if (Math.abs(d) > 3.2) return null;

          const spacing = isMobile ? 285 : 410;
          const x = d * spacing;
          // Curved bend height matching 10-stunts.jpg
          const y = Math.pow(Math.abs(d), 1.65) * 38 - 18;
          // Base road angle + per-card spring-like tail swing during throws
          const tailSwing = reduced ? 0 : Math.max(-14, Math.min(14, vel * (0.9 + (i % 3) * 0.35)));
          const rotDeg = d * 6.5 - tailSwing;
          const scale = 1 - Math.abs(d) * 0.08;
          const zIndex = 100 - Math.round(Math.abs(d) * 10);

          return (
            <article
              key={card.id}
              className="stunt-card"
              style={{
                transform: `translate3d(${x}px, ${y}px, 0) rotate(${rotDeg}deg) scale(${scale})`,
                zIndex,
                opacity: Math.max(0.2, 1 - Math.max(0, Math.abs(d) - 2.1)),
              }}
            >
              <img
                src={isMobile ? card.phone : card.card}
                srcSet={`${card.phone} 480w, ${card.card} 760w`}
                sizes="(max-width: 859px) 270px, 380px"
                alt={`${card.title}: ${card.car}`}
                className="stunt-card-img"
                loading={Math.abs(d) <= 2.2 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
              />
              <div className="stunt-card-scrim" />
              <span className="stunt-card-num tabular">{card.num}</span>
              <div className="stunt-card-body">
                <div>
                  <h3 className="stunt-card-title">{card.title}</h3>
                  <p className="stunt-card-caption">{card.caption}</p>
                  <p className="stunt-card-credit">
                    {card.car} · Photo by {card.artist} ({card.license})
                  </p>
                </div>
                <button
                  type="button"
                  className="stunt-open-btn"
                  onClick={(e) => {
                    lastOpenBtnRef.current = e.currentTarget;
                    setOpenIdx(i);
                  }}
                >
                  Open
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Striped racing kerb road band echoing 10-stunts.jpg */}
      <div className="stunts-kerb-wrap" aria-hidden="true">
        <svg className="stunts-kerb-svg" viewBox="0 0 1920 180" preserveAspectRatio="none">
          <defs>
            <path id="kerbCurve" d="M -40 120 Q 480 175 960 95 T 1960 115" />
          </defs>
          <path
            d="M -40 120 Q 480 175 960 95 T 1960 115"
            fill="none"
            stroke="#0d0e12"
            strokeWidth="76"
          />
          <path
            d="M -40 156 Q 480 211 960 131 T 1960 151"
            fill="none"
            stroke="#e8eaee"
            strokeWidth="12"
          />
          <path
            d="M -40 156 Q 480 211 960 131 T 1960 151"
            fill="none"
            stroke="#d92626"
            strokeWidth="12"
            strokeDasharray="34 34"
          />
          <text
            fill="#f3f5f7"
            fontSize="42"
            fontWeight="800"
            letterSpacing="4"
            style={{ fontFamily: 'var(--font-display)', fontVariationSettings: '"wdth" 125' }}
          >
            <textPath href="#kerbCurve" startOffset={`${((-pos * 6) % 30 + 30) % 30 - 15}%`}>
              STAY ON THE THROTTLE &gt;&gt;&gt; TURN IN &gt;&gt;&gt; KICK THE TAIL OUT &gt;&gt;&gt; STAY ON THE THROTTLE &gt;&gt;&gt; TURN IN &gt;&gt;&gt;
            </textPath>
          </text>
        </svg>
      </div>

      {/* Fullscreen Editorial Viewer (11-stunt-open.jpg) */}
      {openCard && (
        <div
          className="stunt-modal"
          role="dialog"
          aria-modal="true"
          aria-label={openCard.title}
        >
          <img
            src={isMobile ? openCard.tall : openCard.wide}
            alt={`${openCard.title}: ${openCard.car}`}
            className="stunt-modal-img"
          />
          <div className="stunt-modal-scrim" />

          <div className="stunt-modal-info">
            <h3 className="stunt-modal-title display-wide">{openCard.title}</h3>
            <p className="stunt-modal-caption">{openCard.caption}</p>
            <p className="stunt-modal-credit">
              {openCard.car}. Photo by{' '}
              <a href={openCard.sourceUrl} target="_blank" rel="noreferrer">
                {openCard.artist}
              </a>{' '}
              (
              <a href={openCard.licenseUrl} target="_blank" rel="noreferrer">
                {openCard.license}
              </a>
              ).
            </p>
          </div>

          <div className="stunt-modal-actions">
            <button
              type="button"
              className="stunts-arrow"
              aria-label="Previous photograph"
              onClick={() => setOpenIdx((i) => (i === null ? null : (i - 1 + COUNT) % COUNT))}
            >
              ←
            </button>
            <button
              type="button"
              className="stunts-arrow"
              aria-label="Next photograph"
              onClick={() => setOpenIdx((i) => (i === null ? null : (i + 1) % COUNT))}
            >
              →
            </button>
            <button
              type="button"
              className="btn-paper"
              onClick={() => {
                setOpenIdx(null);
                setTimeout(() => lastOpenBtnRef.current?.focus(), 20);
              }}
            >
              Back to the road
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
