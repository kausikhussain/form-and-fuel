'use client';

import { useEffect, useState } from 'react';

/**
 * Rolling mechanical mileage counter for bay horsepower (03-bay.jpg).
 * Starts rolling from the previous car's horsepower so drums turn the way you walk.
 */
export function RollingCounter({
  value,
  unit = 'PS',
}: {
  value: number;
  unit?: string;
}) {
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const start = shown;
    const diff = value - start;
    if (diff === 0) return;
    const startTime = performance.now();
    const duration = 520;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(start + diff * ease));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const digits = String(shown).padStart(4, '0').split('');

  return (
    <div className="rolling-counter tabular" aria-label={`${value} ${unit}`}>
      {digits.map((d, i) => (
        <span
          key={i}
          className={`rolling-digit ${i === digits.length - 1 ? 'is-accent' : ''}`}
        >
          {d}
        </span>
      ))}
      <span className="rolling-unit">{unit}</span>
    </div>
  );
}
