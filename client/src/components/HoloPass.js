'use client';

import { useRef } from 'react';

// Barcode bar positions, calculated once
const widths = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 3, 1, 2, 4, 1, 2, 1, 3];
let cursor = 0;
const bars = widths.map((w, i) => {
  const bar = { x: cursor, w: w * 2 };
  cursor += w * 2 + (i % 2 ? 3 : 2);
  return bar;
});

export default function HoloPass() {
  const stage = useRef(null);
  const frame = useRef(0);

  // Moves the tilt and the light with the pointer, without re-rendering React
  const handleMove = (e) => {
    const el = stage.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--ry', `${(x - 0.5) * 24}deg`);
      el.style.setProperty('--rx', `${(0.5 - y) * 18}deg`);
      el.style.setProperty('--mx', `${x * 100}%`);
      el.style.setProperty('--my', `${y * 100}%`);
    });
  };

  const handleLeave = () => {
    const el = stage.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '30%');
  };

  return (
    <div
      className="pass-stage"
      ref={stage}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      role="img"
      aria-label="Illustration of a holographic AIRVERSE event access pass with floating tickets"
    >
      <div className="pass-scene">
        <span className="orb orb-coral" />
        <span className="orb orb-cobalt" />
        <span className="ring" />

        <svg className="shape shape-tri" viewBox="0 0 60 60" width="58" height="58">
          <path d="M30 6 56 52H4z" fill="#F5C85B" stroke="#14204A" strokeWidth="3" strokeLinejoin="round" />
        </svg>
        <svg className="shape shape-star" viewBox="0 0 60 60" width="64" height="64">
          <path d="M30 2C33 20 40 27 58 30 40 33 33 40 30 58 27 40 20 33 2 30 20 27 27 20 30 2Z" fill="#DCCAFF" stroke="#14204A" strokeWidth="3" strokeLinejoin="round" />
        </svg>

        <div className="mini mini-a"><div className="mini-body"><span>Admit one</span><i /></div></div>
        <div className="mini mini-b"><div className="mini-body"><span>Front row</span><i /></div></div>
        <div className="mini mini-c"><div className="mini-body"><span>Day pass</span><i /></div></div>

        <div className="pass-edge" />
        <div className="pass">
          <span className="pass-slot" />
          <div className="pass-brand">
            <svg width="34" height="34" viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="22" fill="#14204A" />
              <ellipse cx="24" cy="24" rx="16" ry="7" fill="none" stroke="#DCCAFF" strokeWidth="2.5" transform="rotate(-24 24 24)" />
              <circle cx="35" cy="17" r="4" fill="#FF8A76" />
              <circle cx="24" cy="24" r="5" fill="#F5C85B" />
            </svg>
            <span>AIRVERSE</span>
          </div>
          <div className="pass-glass">
            <p className="pass-uni">Air University</p>
            <p className="pass-name">Event access pass</p>
          </div>
          <span className="pass-holo" />
          <div className="pass-foot">
            <svg width="130" height="40" viewBox={`0 0 ${cursor} 40`} preserveAspectRatio="none" aria-hidden="true">
              {bars.map((b, i) => (
                <rect key={i} x={b.x} y="0" width={b.w} height="40" fill="#14204A" />
              ))}
            </svg>
            <p>Sample pass</p>
          </div>
        </div>
      </div>
    </div>
  );
}