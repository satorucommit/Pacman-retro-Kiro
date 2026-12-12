import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine } from './engine/GameEngine';
import { soundEngine } from './engine/SoundEngine';
import { GameRenderer } from './components/GameRenderer';
import { BottomBar, TopHud, TouchPad } from './components/GameUI';
import { StartScreen } from './components/StartScreen';
import { Direction, FruitType, GameState, GameStatus } from './types/game';
import { GAME_CONFIG } from './config/gameConfig';
import './App.css';

interface HudSnapshot {
  score: number;
  highScore: number;
  lives: number;
  level: number;
  gameStatus: GameStatus;
  collectedFruits: FruitType[];
}

function extractHud(state: GameState): HudSnapshot {
  return {
    score: state.score,
    highScore: state.highScore,
    lives: state.lives,
    level: state.level,
    gameStatus: state.gameStatus,
    collectedFruits: [...state.collectedFruits]
  };
}

const FIXED_STEP_MS = 1000 / GAME_CONFIG.FPS;

const App: React.FC = () => {
  const engineRef = useRef<GameEngine>(new GameEngine());
  const gameStateRef = useRef<GameState>(engineRef.current.getGameState());
  const [hud, setHud] = useState<HudSnapshot>(() => extractHud(gameStateRef.current));
  const [showStartScreen, setShowStartScreen] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const showStartRef = useRef<boolean>(showStartScreen);
  showStartRef.current = showStartScreen;

  const syncHudIfChanged = useCallback(() => {
    const s = engineRef.current.getGameState();
    gameStateRef.current = s;
    setHud(prev => {
      if (
        prev.score === s.score &&
        prev.highScore === s.highScore &&
        prev.lives === s.lives &&
        prev.level === s.level &&
        prev.gameStatus === s.gameStatus &&
        prev.collectedFruits.length === s.collectedFruits.length
      ) {
        return prev;
      }
      return extractHud(s);
    });
  }, []);

  const handleStartFromTitle = useCallback(() => {
    engineRef.current.startFromTitleScreen();
    setShowStartScreen(false);
    syncHudIfChanged();
  }, [syncHudIfChanged]);

  const handleReturnToTitle = useCallback(() => {
    engineRef.current.restartGame();
    setShowStartScreen(true);
    syncHudIfChanged();
  }, [syncHudIfChanged]);

  const handleDirection = useCallback(
    (dir: Direction) => {
      if (showStartRef.current) return;
      engineRef.current.queueDirection(dir);
      syncHudIfChanged();
    },
    [syncHudIfChanged]
  );

  const handleRestart = useCallback(() => {
    engineRef.current.restartGame();
    syncHudIfChanged();
  }, [syncHudIfChanged]);

  const handleTogglePause = useCallback(() => {
    if (showStartRef.current) {
      handleStartFromTitle();
      return;
    }
    const status = engineRef.current.getGameState().gameStatus;
    if (status === 'GAME_OVER') {
      engineRef.current.startFromTitleScreen();
    } else {
      engineRef.current.togglePause();
    }
    syncHudIfChanged();
  }, [handleStartFromTitle, syncHudIfChanged]);

  const handleToggleMute = useCallback(() => {
    setMuted(soundEngine.toggleMute());
  }, []);

  // Fixed-timestep simulation loop (independent of monitor refresh rate)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(now - lastTime, 100);
      lastTime = now;

      if (!showStartRef.current) {
        accumulator += elapsed;
        let stepped = false;
        while (accumulator >= FIXED_STEP_MS) {
          engineRef.current.step();
          accumulator -= FIXED_STEP_MS;
          stepped = true;
        }
        if (stepped) {
          syncHudIfChanged();
        }
      } else {
        accumulator = 0;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [syncHudIfChanged]);

  // Keyboard listener (registered once, reads live refs)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if (
        [
          'arrowup',
          'arrowdown',
          'arrowleft',
          'arrowright',
          'w',
          'a',
          's',
          'd',
          ' ',
          'enter',
          'p',
          'r',
          'm',
          'escape'
        ].includes(key)
      ) {
        event.preventDefault();
      }

      if (showStartRef.current) {
        if (key === ' ' || key === 'enter') {
          handleStartFromTitle();
        } else if (key === 'm') {
          handleToggleMute();
        }
        return;
      }

      switch (key) {
        case 'arrowup':
        case 'w':
          handleDirection(Direction.UP);
          break;
        case 'arrowdown':
        case 's':
          handleDirection(Direction.DOWN);
          break;
        case 'arrowleft':
        case 'a':
          handleDirection(Direction.LEFT);
          break;
        case 'arrowright':
        case 'd':
          handleDirection(Direction.RIGHT);
          break;
        case ' ':
        case 'p':
          handleTogglePause();
          break;
        case 'enter':
          if (engineRef.current.getGameState().gameStatus === 'GAME_OVER') {
            engineRef.current.startFromTitleScreen();
            syncHudIfChanged();
          } else if (engineRef.current.getGameState().gameStatus === 'READY') {
            engineRef.current.startGame();
            syncHudIfChanged();
          }
          break;
        case 'r':
          handleRestart();
          break;
        case 'm':
          handleToggleMute();
          break;
        case 'escape':
          handleReturnToTitle();
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleDirection,
    handleRestart,
    handleReturnToTitle,
    handleStartFromTitle,
    handleToggleMute,
    handleTogglePause,
    syncHudIfChanged
  ]);

  // Touch swipe support on the maze stage
  const onTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      handleDirection(dx > 0 ? Direction.RIGHT : Direction.LEFT);
    } else {
      handleDirection(dy > 0 ? Direction.DOWN : Direction.UP);
    }
  };

  return (
    <main className="pacman-shell">
      <section className="arcade-cabinet" aria-label="Classic Pac-Man">
        <TopHud hud={hud} muted={muted} onToggleMute={handleToggleMute} />

        <div
          className="maze-stage"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {showStartScreen ? (
            <StartScreen onStart={handleStartFromTitle} />
          ) : (
            <>
              <GameRenderer gameStateRef={gameStateRef} className="maze-canvas" />

              {hud.gameStatus === 'PAUSED' && (
                <div className="stage-overlay">
                  <div className="overlay-card">
                    <h2 className="overlay-title">PAUSED</h2>
                    <div className="overlay-actions">
                      <button
                        type="button"
                        className="arcade-btn primary"
                        onClick={handleTogglePause}
                      >
                        RESUME
                      </button>
                      <button
                        type="button"
                        className="arcade-btn"
                        onClick={handleRestart}
                      >
                        RESTART
                      </button>
                      <button
                        type="button"
                        className="arcade-btn"
                        onClick={handleReturnToTitle}
                      >
                        TITLE
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {hud.gameStatus === 'GAME_OVER' && (
                <div className="stage-overlay stage-overlay-bottom">
                  <div className="overlay-actions">
                    <button
                      type="button"
                      className="arcade-btn primary"
                      onClick={() => {
                        engineRef.current.startFromTitleScreen();
                        syncHudIfChanged();
                      }}
                    >
                      PLAY AGAIN
                    </button>
                    <button
                      type="button"
                      className="arcade-btn"
                      onClick={handleReturnToTitle}
                    >
                      TITLE
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <BottomBar lives={hud.lives} collectedFruits={hud.collectedFruits} />

        {!showStartScreen && <TouchPad onDirection={handleDirection} />}

        <div className="controls-strip" aria-label="Keyboard shortcuts">
          {showStartScreen ? (
            <>
              <span>
                <b>START</b> SPACE / ENTER
              </span>
              <span>
                <b>SOUND</b> M
              </span>
            </>
          ) : (
            <>
              <span>
                <b>MOVE</b> ARROWS / WASD
              </span>
              <span>
                <b>PAUSE</b> SPACE
              </span>
              <span>
                <b>RESTART</b> R
              </span>
              <span>
                <b>TITLE</b> ESC
              </span>
              <span>
                <b>SOUND</b> M
              </span>
            </>
          )}
        </div>
      </section>
    </main>
  );
};

export default App;
