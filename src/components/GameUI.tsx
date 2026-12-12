import React, { useEffect, useRef } from 'react';
import { Direction, FruitType, GameStatus } from '../types/game';
import { renderFruit } from './GameRenderer';

interface HudSnapshot {
  score: number;
  highScore: number;
  lives: number;
  level: number;
  gameStatus: GameStatus;
  collectedFruits: FruitType[];
}

interface TopHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({ hud, muted, onToggleMute }) => {
  return (
    <header className="arcade-top-hud">
      <div className="hud-col">
        <span className="hud-label">1UP</span>
        <span className="hud-value">{hud.score.toString().padStart(2, '0')}</span>
      </div>
      <div className="hud-col hud-center">
        <span className="hud-label">HIGH SCORE</span>
        <span className="hud-value">{hud.highScore.toString().padStart(2, '0')}</span>
      </div>
      <div className="hud-col hud-right">
        <span className="hud-label">LEVEL</span>
        <div className="hud-level-row">
          <span className="hud-value">{hud.level}</span>
          <button
            type="button"
            className="sound-btn"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Sound Off (M)' : 'Sound On (M)'}
          >
            {muted ? 'MUTE' : 'SFX'}
          </button>
        </div>
      </div>
    </header>
  );
};

interface BottomBarProps {
  lives: number;
  collectedFruits: FruitType[];
}

const FruitBadge: React.FC<{ type: FruitType }> = ({ type }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 22, 22);
    renderFruit(ctx, type, 11, 11);
  }, [type]);

  return <canvas ref={canvasRef} width={22} height={22} className="fruit-icon" />;
};

export const BottomBar: React.FC<BottomBarProps> = ({ lives, collectedFruits }) => {
  const displayLives = Math.max(0, Math.min(lives - 1, 5));
  const recentFruits = collectedFruits.slice(-7);

  return (
    <footer className="arcade-bottom-bar">
      <div className="lives-row" aria-label={`Lives remaining: ${lives}`}>
        {Array.from({ length: displayLives }, (_, idx) => (
          <svg
            key={idx}
            className="life-pacman-svg"
            viewBox="0 0 20 20"
            width="18"
            height="18"
          >
            <path
              d="M10,10 L18.5,5 A9,9 0 1,0 18.5,15 Z"
              fill="#ffff00"
            />
          </svg>
        ))}
      </div>

      <div className="fruit-tray">
        {recentFruits.map((fruit, idx) => (
          <FruitBadge key={`${fruit}-${idx}`} type={fruit} />
        ))}
      </div>
    </footer>
  );
};

interface TouchPadProps {
  onDirection: (dir: Direction) => void;
}

export const TouchPad: React.FC<TouchPadProps> = ({ onDirection }) => {
  const handlePress = (dir: Direction) => (e: React.PointerEvent) => {
    e.preventDefault();
    onDirection(dir);
  };

  return (
    <div className="touch-dpad" aria-label="Touch directional controls">
      <button
        type="button"
        className="dpad-btn dpad-up"
        onPointerDown={handlePress(Direction.UP)}
        aria-label="Move Up"
      >
        ▲
      </button>
      <button
        type="button"
        className="dpad-btn dpad-left"
        onPointerDown={handlePress(Direction.LEFT)}
        aria-label="Move Left"
      >
        ◀
      </button>
      <button
        type="button"
        className="dpad-btn dpad-right"
        onPointerDown={handlePress(Direction.RIGHT)}
        aria-label="Move Right"
      >
        ▶
      </button>
      <button
        type="button"
        className="dpad-btn dpad-down"
        onPointerDown={handlePress(Direction.DOWN)}
        aria-label="Move Down"
      >
        ▼
      </button>
    </div>
  );
};
