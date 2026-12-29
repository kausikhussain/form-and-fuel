'use client';

import { useEffect, useRef, useState } from 'react';
import { BaylineLogoMark } from '@/components/navigation/BaylineLogoMark';
import { baylineAudio } from '@/lib/audio';
import { scrollDirector } from '@/lib/scrollDirector';
import { getState, setState, subscribeSelector } from '@/state/store';
import type { SectionGround, SectionId } from '@/types/bayline';
import './Header.css';

const NAV_ITEMS: { id: SectionId; label: string }[] = [
  { id: 'showroom', label: 'Showroom' },
  { id: 'race', label: '0 to 100' },
  { id: 'wind-tunnel', label: 'Wind tunnel' },
  { id: 'stunts', label: 'Stunts' },
  { id: 'films', label: 'Films' },
  { id: 'all-seven', label: 'All seven' },
];

export function Header() {
  const [active, setActive] = useState<SectionId>('showroom');
  const [progress, setProgress] = useState(0);
  const [ground, setGround] = useState<SectionGround>('dark');
  const [hidden, setHidden] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastScrollY = useRef(0);
  const holdUntilRef = useRef(0);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const unsub = subscribeSelector(
      (s) => ({
        a: s.activeSection,
        p: Math.round(s.activeSectionProgress * 50),
        g: s.headerGround,
        se: s.soundEnabled,
      }),
      (v) => {
        setActive(v.a);
        setProgress(getState().activeSectionProgress);
        setGround(v.g);
        setSoundOn(v.se);
      },
      (x, y) => x.a === y.a && x.p === y.p && x.g === y.g && x.se === y.se
    );

    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastScrollY.current;
      lastScrollY.current = y;

      // Never hide while keyboard focus is inside header
      if (headerRef.current?.contains(document.activeElement)) {
        setHidden(false);
        return;
      }

      if (Date.now() < holdUntilRef.current || y < 120) {
        setHidden(false);
        return;
      }
      if (dy > 14) {
        setHidden(true);
      } else if (dy < -8) {
        setHidden(false);
      }
    };

    const onResize = () => {
      holdUntilRef.current = Date.now() + 450;
      if (window.innerWidth > 859) setMenuOpen(false);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    return () => {
      unsub();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  // Track active section and dark/light ground cleanly via scroll check
  useEffect(() => {
    const sectionOrder: SectionId[] = [
      'showroom',
      'race',
      'wind-tunnel',
      'stunts',
      'films',
      'all-seven',
      'book',
      'the-end',
    ];
    let raf = 0;
    const updateActive = () => {
      raf = 0;
      const vh = window.innerHeight;
      const probeY = 44; // under header bar
      let current: SectionId = 'showroom';
      let secProg = 0;
      let secGround: SectionGround = 'dark';

      for (const id of sectionOrder) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= probeY + 120 && r.bottom >= probeY) {
          current = id;
          const total = Math.max(1, r.height - vh);
          secProg = Math.max(0, Math.min(1, -r.top / total));
          if (id === 'race') {
            secGround = 'light';
          } else if (id === 'all-seven') {
            // Smooth daylight to night switch matching scroll
            secGround = secProg < 0.48 ? 'light' : 'dark';
          } else {
            secGround = (el.dataset.ground as SectionGround) ?? 'dark';
          }
          break;
        }
      }

      setState({
        activeSection: current,
        activeSectionProgress: secProg,
        headerGround: secGround,
      });
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(updateActive);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    updateActive();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const navigate = (id: SectionId) => {
    holdUntilRef.current = Date.now() + 700;
    setHidden(false);
    setMenuOpen(false);
    if (id === 'showroom') {
      setState({ inspectorCarId: null });
    }
    scrollDirector.scrollToId(id);
  };

  const toggleSound = () => {
    const next = !soundOn;
    baylineAudio.setEnabled(next);
    setState({ soundEnabled: next });
    if (next) baylineAudio.playPassBy(0.28);
  };

  return (
    <>
      <div className={`bayline-header-wrap ${hidden && !menuOpen ? 'is-hidden' : ''}`}>
        <header
          ref={headerRef}
          className={`bayline-header ${ground === 'light' ? 'is-light' : ''}`}
          aria-label="Primary navigation"
        >
          <div className="bayline-header-inner">
            <button
              type="button"
              className="header-logo-btn"
              onClick={() => navigate('showroom')}
              aria-label="BAYLINE home"
            >
              <span className="header-unskew">
                <BaylineLogoMark id="bayline-header-logo" className="header-logo-svg" />
              </span>
            </button>

            <span className="header-unskew header-concept">
              Unofficial
              <br />
              concept
            </span>

            <nav className="header-nav" aria-label="Showroom sections">
              {NAV_ITEMS.map((item) => {
                const isAct = active === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`header-link ${isAct ? 'is-active' : ''}`}
                    aria-current={isAct ? 'true' : undefined}
                    onClick={() => navigate(item.id)}
                  >
                    {isAct && (
                      <span className="header-gable" aria-hidden="true">
                        <svg
                          className="header-gable-roof"
                          viewBox="0 0 100 46"
                          preserveAspectRatio="none"
                        >
                          <polyline
                            points="0,12 50,1 100,12"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                          />
                        </svg>
                        <span
                          className="header-gable-fill"
                          style={{ width: `${Math.round(Math.max(0.15, progress) * 100)}%` }}
                        />
                      </span>
                    )}
                    <span className="header-unskew">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              className={`header-book-btn ${active === 'book' ? 'is-white' : ''}`}
              onClick={() => navigate('book')}
            >
              <span className="header-unskew">Book a drive</span>
            </button>

            <button
              type="button"
              className="header-sound-btn"
              onClick={toggleSound}
              title="Sound stays muted until real licensed automotive audio files are added"
              aria-label={
                soundOn
                  ? 'Mute audio (currently silent — genuine vehicle audio pending)'
                  : 'Sound toggle (muted — genuine vehicle audio pending)'
              }
              aria-pressed={soundOn}
            >
              <span className="header-unskew">
                {soundOn ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <line x1="23" y1="9" x2="17" y2="15" />
                    <line x1="17" y1="9" x2="23" y2="15" />
                  </svg>
                )}
              </span>
            </button>

            <button
              type="button"
              className="header-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label="Open menu"
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </header>
      </div>

      {/* Slatted full-screen mobile menu */}
      <div
        className={`slat-menu ${menuOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        aria-hidden={!menuOpen}
      >
        {menuOpen && (
          <button
            type="button"
            className="slat-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            Close
          </button>
        )}
        {[...NAV_ITEMS, { id: 'book' as SectionId, label: 'Book a drive' }].map((item, idx) => (
          <div
            key={item.id}
            className="slat-panel"
            style={{ transitionDelay: `${idx * 35}ms` }}
          >
            <button
              type="button"
              className="slat-link"
              style={{ transitionDelay: `${idx * 40 + 80}ms` }}
              onClick={() => navigate(item.id)}
              tabIndex={menuOpen ? 0 : -1}
            >
              {item.label}
            </button>
            <span className="tabular" style={{ opacity: 0.4, fontSize: '0.8rem' }}>
              0{idx + 1}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
