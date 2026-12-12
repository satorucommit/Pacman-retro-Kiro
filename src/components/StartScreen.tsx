import React, { useEffect, useRef } from 'react';

interface StartScreenProps {
  onStart: () => void;
}

const CAST = [
  { color: '#ff0000', role: 'SHADOW', name: '"BLINKY"' },
  { color: '#ffb8ff', role: 'SPEEDY', name: '"PINKY"' },
  { color: '#00ffff', role: 'BASHFUL', name: '"INKY"' },
  { color: '#ffb852', role: 'POKEY', name: '"CLYDE"' }
];

const GhostBadge: React.FC<{ color: string }> = ({ color }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" className="cast-ghost-svg" aria-hidden="true">
    <path
      d="M3,12 A9,9 0 0,1 21,12 L21,21 L18,18.5 L15,21 L12,18.5 L9,21 L6,18.5 L3,21 Z"
      fill={color}
    />
    <ellipse cx="8.8" cy="10.5" rx="2.5" ry="3.2" fill="#ffffff" />
    <ellipse cx="15.2" cy="10.5" rx="2.5" ry="3.2" fill="#ffffff" />
    <circle cx="9.8" cy="10.8" r="1.4" fill="#1919a6" />
    <circle cx="16.2" cy="10.8" r="1.4" fill="#1919a6" />
  </svg>
);

/**
 * Classic 1980s Pac-Man attract / start screen with character cast,
 * live chase animation strip, scoring legend, and start prompt.
 */
export const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  const chaseCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = chaseCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 520;
    const H = 64;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const startTime = performance.now();

    const drawMiniGhost = (
      x: number,
      y: number,
      color: string,
      frightened: boolean,
      facingRight: boolean,
      now: number
    ) => {
      const r = 11;
      const bottom = y + r;
      const left = x - r;
      const right = x + r;
      const step = (right - left) / 3;
      const frame = Math.floor(now / 120) % 2;

      ctx.save();
      ctx.fillStyle = frightened ? '#2121ff' : color;
      ctx.beginPath();
      ctx.arc(x, y - 1, r, Math.PI, 0, false);
      ctx.lineTo(right, bottom - 2);
      if (frame === 0) {
        for (let i = 0; i < 3; i++) {
          const x1 = right - i * step;
          ctx.lineTo(x1 - step / 2, bottom + 1.5);
          ctx.lineTo(x1 - step, bottom - 2);
        }
      } else {
        ctx.lineTo(right - step * 0.5, bottom + 1.5);
        ctx.lineTo(right - step * 1.1, bottom - 2);
        ctx.lineTo(x, bottom + 1.5);
        ctx.lineTo(left + step * 1.1, bottom - 2);
        ctx.lineTo(left + step * 0.5, bottom + 1.5);
        ctx.lineTo(left, bottom - 2);
      }
      ctx.closePath();
      ctx.fill();

      if (frightened) {
        ctx.fillStyle = '#ffb8ae';
        ctx.fillRect(x - 5, y - 4, 3, 3);
        ctx.fillRect(x + 2, y - 4, 3, 3);
        ctx.strokeStyle = '#ffb8ae';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x - 5, y + 3);
        ctx.lineTo(x - 2, y + 1);
        ctx.lineTo(x + 1, y + 3);
        ctx.lineTo(x + 4, y + 1);
        ctx.stroke();
      } else {
        const px = facingRight ? 1.5 : -1.5;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(x - 4, y - 2, 3, 3.8, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 4, y - 2, 3, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1919a6';
        ctx.beginPath();
        ctx.arc(x - 4 + px, y - 2, 1.6, 0, Math.PI * 2);
        ctx.arc(x + 4 + px, y - 2, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawFrame = (now: number) => {
      const cycleSec = ((now - startTime) / 1000) % 7.2;
      const centerY = H / 2;
      const pelletX = 52;

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);

      // Phase 1 (0 -> 3.4s): Ghosts chase Pac-Man left toward power pellet
      // Phase 2 (3.4 -> 7.2s): Pac-Man eats power pellet, chases frightened ghosts right
      const isChaseBack = cycleSec >= 3.4;
      const chaseT = isChaseBack ? (cycleSec - 3.4) / 3.8 : 0;
      const pacX = isChaseBack
        ? pelletX + chaseT * (W + 120 - pelletX)
        : W + 30 - (cycleSec / 3.4) * (W + 30 - pelletX);

      // Draw remaining pellets ahead on the left
      if (!isChaseBack) {
        for (let px = pelletX + 26; px < pacX - 18; px += 24) {
          ctx.fillStyle = '#ffb8ae';
          ctx.fillRect(px - 2, centerY - 2, 4, 4);
        }
        // Blinking power pellet on the left
        if (Math.floor(now / 150) % 2 === 0) {
          ctx.fillStyle = '#ffb8ae';
          ctx.beginPath();
          ctx.arc(pelletX, centerY, 6.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Pac-Man
      const mouth = 0.08 + Math.abs(Math.sin(now / 75)) * 0.58;
      ctx.save();
      ctx.translate(pacX, centerY);
      ctx.rotate(isChaseBack ? 0 : Math.PI);
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 12, mouth, Math.PI * 2 - mouth);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Draw 4 Ghosts (fleeing ahead of Pac-Man in Phase 2)
      CAST.forEach((ghost, idx) => {
        const offset = 34 + idx * 30;
        const gx = isChaseBack
          ? pelletX + offset + chaseT * (W + 30 - pelletX)
          : pacX + offset;
        drawMiniGhost(gx, centerY, ghost.color, isChaseBack, isChaseBack, now);
      });

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="start-screen" role="region" aria-label="Classic Pac-Man Title Screen">
      <div className="start-logo-box">
        <h1 className="start-logo-title">PAC-MAN</h1>
      </div>

      <div className="cast-section">
        <div className="cast-header">
          <span>CHARACTER</span>
          <span>/</span>
          <span>NICKNAME</span>
        </div>

        <div className="cast-list">
          {CAST.map(member => (
            <div key={member.name} className="cast-row" style={{ color: member.color }}>
              <GhostBadge color={member.color} />
              <span className="cast-dash">-</span>
              <span className="cast-role">{member.role}</span>
              <span className="cast-name">{member.name}</span>
            </div>
          ))}
        </div>
      </div>

      <canvas
        ref={chaseCanvasRef}
        className="chase-strip-canvas"
        width={520}
        height={64}
      />

      <div className="points-legend">
        <div className="legend-item">
          <span className="legend-dot-small" />
          <span>10 PTS</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot-power" />
          <span>50 PTS</span>
        </div>
      </div>

      <div className="start-cta">
        <button type="button" className="arcade-btn primary start-play-btn" onClick={onStart}>
          1 PLAYER START
        </button>
        <p className="blink-prompt">PRESS SPACE OR ENTER</p>
      </div>
    </div>
  );
};
