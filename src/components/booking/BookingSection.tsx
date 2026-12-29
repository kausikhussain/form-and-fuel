'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CAR_BY_ID, CARS, getCarPaint } from '@/data/cars';
import { baylineEngine } from '@/engine/engineCore';
import { BookingScene } from '@/engine/scenes/BookingScene';
import { baylineAudio } from '@/lib/audio';
import { getState, setCarPaint, setState, subscribeSelector } from '@/state/store';
import type { CarId } from '@/types/bayline';
import './BookingSection.css';

function buildDateChips(): { iso: string; day: string; date: string; full: string }[] {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const out = [];
  const base = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    out.push({
      iso: d.toISOString().slice(0, 10),
      day: days[d.getDay()],
      date: String(d.getDate()),
      full: `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`,
    });
  }
  return out;
}

export function BookingSection() {
  const paneRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BookingScene | null>(null);

  const [carId, setCarId] = useState<CarId>('gt2');
  const [paints, setPaints] = useState(getState().paintsByCar);
  const [driverName, setDriverName] = useState('');
  const [dayIdx, setDayIdx] = useState(3);
  const [issued, setIssued] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const dates = useMemo(() => buildDateChips(), []);

  useEffect(() => {
    const sc = new BookingScene();
    sc.element = paneRef.current;
    sceneRef.current = sc;
    baylineEngine.registerPane(sc);

    const unsub = subscribeSelector(
      (s) => ({ c: s.bookingCarId, p: s.paintsByCar[s.bookingCarId], i: s.bookingIssued }),
      (v) => {
        setCarId(v.c);
        setPaints(getState().paintsByCar);
        setIssued(v.i);
      },
      (x, y) => x.c === y.c && x.p === y.p && x.i === y.i
    );
    return () => {
      unsub();
      baylineEngine.unregisterPane('book');
    };
  }, []);

  useEffect(() => {
    if (issued) return;
    let alive = true;
    const t = setTimeout(() => {
      if (!alive || !sceneRef.current?.isBuilt || !sceneRef.current?.isVisible) return;
      const snap = sceneRef.current.captureSnapshotDataUrl();
      if (snap && alive) setPreviewUrl(snap);
    }, 520);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [carId, paints, issued]);

  const car = CAR_BY_ID[carId];
  const paint = getCarPaint(car, paints[carId]);
  const selectedDay = dates[dayIdx] ?? dates[0];

  const handleMakePass = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = driverName.trim() || 'Guest Driver';
    setDriverName(cleaned);
    const snap = sceneRef.current?.captureSnapshotDataUrl() ?? null;
    setSnapshotUrl(snap);
    baylineAudio.playPassBy(0.55);
    setState({ bookingIssued: true, bookingDriver: cleaned });
  };

  const handleReset = () => {
    setSnapshotUrl(null);
    setState({ bookingIssued: false });
  };

  const handleDownloadPass = () => {
    // Purely client-side PNG generation — nothing sent or saved on any server
    const c = document.createElement('canvas');
    c.width = 760;
    c.height = 980;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#eef0f3';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = '#0a0c0f';
    ctx.font = '700 24px sans-serif';
    ctx.fillText('BAYLINE', 48, 64);
    ctx.fillText(car.maker, 330, 64);
    ctx.fillText(`Bay ${car.bayIndex}`, 630, 64);

    ctx.font = '800 84px sans-serif';
    ctx.fillText(car.shortName, 48, 152);

    ctx.fillStyle = paint.lightHex;
    ctx.fillRect(48, 190, 664, 310);
    ctx.fillStyle = '#0a0c0f';
    ctx.font = '800 48px sans-serif';
    ctx.fillText(`${car.maker} ${car.model} ${car.variant}`, 76, 360);

    ctx.font = '600 24px sans-serif';
    ctx.fillText(`Paint: ${paint.name}`, 48, 560);
    ctx.fillText(`Driver: ${driverName || 'Guest Driver'}`, 48, 650);
    ctx.fillText(`Day: ${selectedDay.full}`, 48, 710);

    ctx.strokeStyle = '#c92424';
    ctx.lineWidth = 6;
    ctx.strokeRect(430, 760, 280, 96);
    ctx.fillStyle = '#c92424';
    ctx.font = '800 24px sans-serif';
    ctx.fillText('DEMO PASS —', 462, 804);
    ctx.fillText('NOT A BOOKING', 462, 836);

    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `bayline-demo-pass-${car.id}.png`;
    a.click();
  };

  return (
    <section
      id="book"
      data-ground="dark"
      className="book-section"
      aria-label="Book a drive demo pass"
    >
      <div ref={paneRef} className="book-canvas-pane" />

      <div className="book-top-left">
        <h2 className="book-title display-wide">
          Take
          <br />
          one out
        </h2>
      </div>

      <div
        className={`book-stage-word display-mega ${issued ? 'is-driver' : ''}`}
        aria-hidden="true"
      >
        {issued ? driverName || 'Guest Driver' : car.shortName}
      </div>

      <div className="book-layout">
        <div className="book-selector-wrap">
          <div className="book-selector-lbl">Which one?</div>
          <div className="book-selector-row" role="group" aria-label="Choose a vehicle">
            {CARS.map((c) => {
              const act = c.id === carId;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`book-car-card ${act ? 'is-active' : ''}`}
                  aria-pressed={act}
                  onClick={() => {
                    setSnapshotUrl(null);
                    setState({ bookingCarId: c.id, bookingIssued: false });
                  }}
                >
                  <img
                    src={c.photos[0]?.thumb}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={{ width: '100%', height: 42, objectFit: 'cover', marginBottom: 6 }}
                  />
                  <span className="book-car-name">{c.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form className="pass-wrap" onSubmit={handleMakePass} aria-label="Demo pass form">
          <div className="pass-top">
            <div className="pass-meta-row">
              <strong>Bayline</strong>
              <span>{car.maker}</span>
              <strong>Bay {car.bayIndex}</strong>
            </div>
            <div className="pass-model">{car.shortName}</div>

            <div className="pass-preview">
              <div className="pass-preview-slash" style={{ backgroundColor: paint.lightHex }} />
              {snapshotUrl || previewUrl ? (
                <img src={snapshotUrl || previewUrl || ''} alt={`Snapshot of ${car.maker} ${car.model}`} />
              ) : (
                <img src={car.photos[0]?.thumb} alt={`${car.maker} ${car.model} ${car.variant}`} loading="lazy" decoding="async" />
              )}
            </div>

            <div className="pass-paint-row">
              <span>Paint</span>
              <strong>{paint.name}</strong>
            </div>
            <div className="pass-swatches" role="radiogroup" aria-label="Booking paint colour">
              {car.paints.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={p.id === paint.id}
                  aria-label={p.name}
                  className={`pass-swatch ${p.id === paint.id ? 'is-active' : ''}`}
                  style={{ backgroundColor: p.hex }}
                  onClick={() => setCarPaint(car.id, p.id)}
                />
              ))}
            </div>
          </div>

          <div className={`pass-stub ${issued ? 'is-torn' : ''}`}>
            {!issued ? (
              <>
                <label htmlFor="bayline-driver-name" className="pass-field-lbl">
                  Driver
                </label>
                <input
                  id="bayline-driver-name"
                  type="text"
                  className="pass-input"
                  placeholder="Your name"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  maxLength={32}
                />

                <div className="pass-field-lbl">
                  <span>Day</span>
                  <strong style={{ color: '#0a0c0f' }}>{selectedDay.full}</strong>
                </div>
                <div className="pass-days" role="radiogroup" aria-label="Select demo day">
                  {dates.map((d, i) => (
                    <button
                      key={d.iso}
                      type="button"
                      role="radio"
                      aria-checked={i === dayIdx}
                      className={`pass-day-btn ${i === dayIdx ? 'is-active' : ''}`}
                      onClick={() => setDayIdx(i)}
                    >
                      <span>{d.day}</span>
                      <strong>{d.date}</strong>
                    </button>
                  ))}
                </div>

                <button type="submit" className="pass-submit-btn">
                  Create demo pass
                </button>
                <p className="pass-demo-note">Concept demo only — no booking is created and nothing is sent or saved.</p>
              </>
            ) : (
              <>
                <div className="pass-field-lbl">Driver</div>
                <div className="pass-driver-display">{driverName || 'Guest Driver'}</div>
                <div className="pass-field-lbl">Day</div>
                <div className="pass-driver-display" style={{ fontSize: '1.35rem' }}>
                  {selectedDay.full}
                </div>

                <div className="pass-stamp" aria-live="polite">
                  DEMO PASS —
                  <br />
                  NOT A BOOKING
                </div>

                <div className="pass-done-actions">
                  <button
                    type="button"
                    className="pass-submit-btn"
                    onClick={handleDownloadPass}
                  >
                    Save the pass
                  </button>
                  <button
                    type="button"
                    className="pass-day-btn"
                    style={{ fontWeight: 700, border: '1.5px solid #0a0c0f' }}
                    onClick={handleReset}
                  >
                    Bring it back
                  </button>
                </div>
              </>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
