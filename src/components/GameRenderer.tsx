import React, { useEffect, useRef } from 'react';
import {
  CellType,
  Direction,
  FruitType,
  GameState,
  Ghost,
  GhostState,
  PacMan
} from '../types/game';
import {
  FRUIT_SPAWN_TILE,
  GAME_CONFIG,
  tileToPixelCenter
} from '../config/gameConfig';

interface GameRendererProps {
  gameStateRef: React.MutableRefObject<GameState>;
  className?: string;
}

const LOGICAL_WIDTH = GAME_CONFIG.MAZE_WIDTH * GAME_CONFIG.CELL_SIZE;
const LOGICAL_HEIGHT = GAME_CONFIG.MAZE_HEIGHT * GAME_CONFIG.CELL_SIZE;

/**
 * High-DPI Canvas renderer for classic 1980s Pac-Man visuals.
 * Reads directly from gameStateRef at 60fps with zero React re-render overhead.
 */
export const GameRenderer: React.FC<GameRendererProps> = ({
  gameStateRef,
  className
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const configureSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = LOGICAL_WIDTH * dpr;
      canvas.height = LOGICAL_HEIGHT * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    configureSize();
    window.addEventListener('resize', configureSize);

    let rafId = 0;
    const drawFrame = (now: number) => {
      const state = gameStateRef.current;
      renderScene(ctx, state, now);
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', configureSize);
    };
  }, [gameStateRef]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={LOGICAL_WIDTH}
      height={LOGICAL_HEIGHT}
    />
  );
};

function renderScene(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  nowMs: number
): void {
  // Pure arcade black background
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  renderMazeWalls(ctx, state.maze, state.levelFlashState);
  renderGhostDoor(ctx, state.maze);
  renderPellets(ctx, state.maze, nowMs);

  if (state.activeFruit) {
    renderFruit(
      ctx,
      state.activeFruit.type,
      state.activeFruit.position.x,
      state.activeFruit.position.y
    );
  }

  if (state.gameStatus !== 'DYING' && state.gameStatus !== 'GAME_OVER') {
    state.ghosts.forEach(ghost => renderGhost(ctx, ghost, nowMs));
  }

  if (state.gameStatus !== 'GAME_OVER') {
    renderPacMan(ctx, state.pacman, state.gameStatus === 'DYING');
  }

  // Floating score popups (200, 400, 800, 1600, fruit points)
  state.popups.forEach(popup => {
    ctx.save();
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.position.x, popup.position.y);
    ctx.restore();
  });

  // Classic in-maze READY! / GAME OVER banners below ghost house
  if (state.gameStatus === 'READY') {
    const pos = tileToPixelCenter(FRUIT_SPAWN_TILE.x, FRUIT_SPAWN_TILE.y);
    ctx.save();
    ctx.font = 'bold 13px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffff00';
    ctx.fillText('READY!', pos.x, pos.y + 1);
    ctx.restore();
  } else if (state.gameStatus === 'GAME_OVER') {
    const pos = tileToPixelCenter(FRUIT_SPAWN_TILE.x, FRUIT_SPAWN_TILE.y);
    ctx.save();
    ctx.font = 'bold 13px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff2a2a';
    ctx.fillText('GAME  OVER', pos.x, pos.y + 1);
    ctx.restore();
  }
}

/**
 * Seamless rounded arcade maze walls using vertex-based contour segments.
 */
function renderMazeWalls(
  ctx: CanvasRenderingContext2D,
  maze: CellType[][],
  flashWhite: boolean
): void {
  const S = GAME_CONFIG.CELL_SIZE;
  const half = S / 2;
  const pad = 5;
  const rConvex = half - pad; // 7
  const rConcave = half + pad; // 17
  const rows = maze.length;
  const cols = maze[0].length;

  const isWall = (x: number, y: number): boolean => {
    if (x < 0 || x >= cols || y < 0 || y >= rows) return false;
    return maze[y][x] === CellType.WALL;
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const traceContours = () => {
    ctx.beginPath();

    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= cols; x++) {
        const vx = x * S;
        const vy = y * S;

        const a = isWall(x - 1, y - 1) ? 1 : 0; // NW
        const b = isWall(x, y - 1) ? 1 : 0;     // NE
        const c = isWall(x - 1, y) ? 1 : 0;     // SW
        const d = isWall(x, y) ? 1 : 0;         // SE
        const mask = (a << 3) | (b << 2) | (c << 1) | d;

        switch (mask) {
          // Straight horizontal edges
          case 0b0011: // C & D
            ctx.moveTo(vx - half, vy + pad);
            ctx.lineTo(vx + half, vy + pad);
            break;
          case 0b1100: // A & B
            ctx.moveTo(vx - half, vy - pad);
            ctx.lineTo(vx + half, vy - pad);
            break;

          // Straight vertical edges
          case 0b1010: // A & C
            ctx.moveTo(vx - pad, vy - half);
            ctx.lineTo(vx - pad, vy + half);
            break;
          case 0b0101: // B & D
            ctx.moveTo(vx + pad, vy - half);
            ctx.lineTo(vx + pad, vy + half);
            break;

          // Convex corners (1 wall tile)
          case 0b0001: // D only (SE)
            ctx.moveTo(vx + pad, vy + half);
            ctx.arc(vx + half, vy + half, rConvex, Math.PI, Math.PI * 1.5, false);
            break;
          case 0b0010: // C only (SW)
            ctx.moveTo(vx - half, vy + pad);
            ctx.arc(vx - half, vy + half, rConvex, Math.PI * 1.5, Math.PI * 2, false);
            break;
          case 0b1000: // A only (NW)
            ctx.moveTo(vx - pad, vy - half);
            ctx.arc(vx - half, vy - half, rConvex, 0, Math.PI * 0.5, false);
            break;
          case 0b0100: // B only (NE)
            ctx.moveTo(vx + half, vy - pad);
            ctx.arc(vx + half, vy - half, rConvex, Math.PI * 0.5, Math.PI, false);
            break;

          // Concave corners (3 wall tiles, 1 open)
          case 0b1011: // B open (NE)
            ctx.moveTo(vx - pad, vy - half);
            ctx.arc(vx + half, vy - half, rConcave, Math.PI, Math.PI * 0.5, true);
            break;
          case 0b0111: // A open (NW)
            ctx.moveTo(vx + pad, vy - half);
            ctx.arc(vx - half, vy - half, rConcave, 0, Math.PI * 0.5, false);
            break;
          case 0b1101: // C open (SW)
            ctx.moveTo(vx - half, vy - pad);
            ctx.arc(vx - half, vy + half, rConcave, Math.PI * 1.5, Math.PI * 2, false);
            break;
          case 0b1110: // D open (SE)
            ctx.moveTo(vx - pad, vy + half);
            ctx.arc(vx + half, vy + half, rConcave, Math.PI, Math.PI * 1.5, false);
            break;

          // Diagonal saddles (2 opposite wall tiles)
          case 0b1001: // A & D
            ctx.moveTo(vx - pad, vy - half);
            ctx.arc(vx - half, vy - half, rConvex, 0, Math.PI * 0.5, false);
            ctx.moveTo(vx + pad, vy + half);
            ctx.arc(vx + half, vy + half, rConvex, Math.PI, Math.PI * 1.5, false);
            break;
          case 0b0110: // B & C
            ctx.moveTo(vx + half, vy - pad);
            ctx.arc(vx + half, vy - half, rConvex, Math.PI * 0.5, Math.PI, false);
            ctx.moveTo(vx - half, vy + pad);
            ctx.arc(vx - half, vy + half, rConvex, Math.PI * 1.5, Math.PI * 2, false);
            break;

          default:
            break;
        }
      }
    }
  };

  traceContours();

  // Subtle ambient outer stroke
  ctx.strokeStyle = flashWhite ? 'rgba(255, 255, 255, 0.35)' : 'rgba(33, 33, 255, 0.35)';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Crisp classic arcade blue contour
  ctx.strokeStyle = flashWhite ? '#ffffff' : '#2121ff';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.restore();
}

function renderGhostDoor(ctx: CanvasRenderingContext2D, maze: CellType[][]): void {
  const S = GAME_CONFIG.CELL_SIZE;
  ctx.save();
  ctx.fillStyle = '#ffb8ff';

  for (let y = 0; y < maze.length; y++) {
    for (let x = 0; x < maze[y].length; x++) {
      if (maze[y][x] === CellType.GHOST_DOOR) {
        const px = x * S;
        const py = y * S + S / 2 - 2;
        ctx.fillRect(px - 5, py, S + 10, 4);
      }
    }
  }
  ctx.restore();
}

function renderPellets(
  ctx: CanvasRenderingContext2D,
  maze: CellType[][],
  nowMs: number
): void {
  const S = GAME_CONFIG.CELL_SIZE;
  const half = S / 2;
  const showPower = Math.floor(nowMs / 160) % 2 === 0;

  ctx.fillStyle = '#ffb8ae';

  for (let y = 0; y < maze.length; y++) {
    for (let x = 0; x < maze[y].length; x++) {
      const cell = maze[y][x];
      if (cell === CellType.PELLET) {
        ctx.fillRect(x * S + half - 2, y * S + half - 2, 4, 4);
      } else if (cell === CellType.POWER_PELLET && showPower) {
        ctx.beginPath();
        ctx.arc(x * S + half, y * S + half, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function renderPacMan(
  ctx: CanvasRenderingContext2D,
  pacman: PacMan,
  isDying: boolean
): void {
  const cx = pacman.position.x;
  const cy = pacman.position.y;
  const radius = GAME_CONFIG.CELL_SIZE * 0.48;

  ctx.save();
  ctx.fillStyle = '#ffff00';

  if (isDying) {
    const p = pacman.deathProgress;
    if (p < 0.88) {
      const openAngle = Math.PI * (p / 0.88);
      const start = -Math.PI / 2 + openAngle;
      const end = Math.PI * 1.5 - openAngle;
      if (end > start) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, start, end);
        ctx.closePath();
        ctx.fill();
      }
    } else if (p < 0.98) {
      // Classic final starburst pop
      const burstRadius = radius * (1 - (p - 0.88) / 0.1) + 4;
      ctx.strokeStyle = '#ffff00';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * 3, cy + Math.sin(angle) * 3);
        ctx.lineTo(
          cx + Math.cos(angle) * burstRadius,
          cy + Math.sin(angle) * burstRadius
        );
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  let rotation = 0;
  switch (pacman.facing) {
    case Direction.RIGHT:
      rotation = 0;
      break;
    case Direction.DOWN:
      rotation = Math.PI * 0.5;
      break;
    case Direction.LEFT:
      rotation = Math.PI;
      break;
    case Direction.UP:
      rotation = Math.PI * 1.5;
      break;
    default:
      rotation = Math.PI;
  }

  const mouth = pacman.mouthAngle;
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, radius, mouth, Math.PI * 2 - mouth);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function renderGhost(
  ctx: CanvasRenderingContext2D,
  ghost: Ghost,
  nowMs: number
): void {
  const cx = ghost.position.x;
  const cy = ghost.position.y;
  const r = GAME_CONFIG.CELL_SIZE * 0.46;
  const bottom = cy + r;
  const left = cx - r;
  const right = cx + r;

  ctx.save();

  const isEaten =
    ghost.state === GhostState.EATEN ||
    ghost.state === GhostState.ENTERING_HOUSE;
  const isFrightened = ghost.state === GhostState.FRIGHTENED;

  if (!isEaten) {
    let bodyColor = ghost.color;
    if (isFrightened) {
      bodyColor = ghost.isFlashing ? '#ffffff' : '#2121ff';
    }

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    // Classic rounded dome top
    ctx.arc(cx, cy - 1, r, Math.PI, 0, false);
    ctx.lineTo(right, bottom - 2);

    // 2-frame classic scalloped skirt
    const skirtFrame = Math.floor(nowMs / 130) % 2;
    const width = right - left;
    const lobes = 3;
    const step = width / lobes;
    if (skirtFrame === 0) {
      for (let i = 0; i < lobes; i++) {
        const x1 = right - i * step;
        const xMid = x1 - step / 2;
        const x2 = x1 - step;
        ctx.lineTo(xMid, bottom + 1.5);
        ctx.lineTo(x2, bottom - 2.5);
      }
    } else {
      ctx.lineTo(right - step * 0.5, bottom + 1.5);
      ctx.lineTo(right - step * 1.1, bottom - 2.5);
      ctx.lineTo(cx, bottom + 1.5);
      ctx.lineTo(left + step * 1.1, bottom - 2.5);
      ctx.lineTo(left + step * 0.5, bottom + 1.5);
      ctx.lineTo(left, bottom - 2);
    }

    ctx.closePath();
    ctx.fill();
  }

  // Eyes / frightened expression
  if (isFrightened && !isEaten) {
    const faceColor = ghost.isFlashing ? '#ff0000' : '#ffb8ae';
    ctx.fillStyle = faceColor;
    ctx.fillRect(cx - 5, cy - 4, 3, 3);
    ctx.fillRect(cx + 2, cy - 4, 3, 3);

    // Classic squiggly frightened mouth
    ctx.strokeStyle = faceColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 3);
    ctx.lineTo(cx - 4, cy + 1);
    ctx.lineTo(cx - 2, cy + 3);
    ctx.lineTo(cx, cy + 1);
    ctx.lineTo(cx + 2, cy + 3);
    ctx.lineTo(cx + 4, cy + 1);
    ctx.lineTo(cx + 6, cy + 3);
    ctx.stroke();
  } else {
    // Classic white oval eyes + directional blue pupils
    let px = 0;
    let py = 0;
    switch (ghost.direction) {
      case Direction.LEFT:
        px = -1.7;
        break;
      case Direction.RIGHT:
        px = 1.7;
        break;
      case Direction.UP:
        py = -1.7;
        break;
      case Direction.DOWN:
        py = 1.7;
        break;
    }

    const eyeOffsetX = 4.2;
    const eyeY = cy - 2.5;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - eyeOffsetX, eyeY, 3.2, 4.1, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + eyeOffsetX, eyeY, 3.2, 4.1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1919a6';
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX + px, eyeY + py, 1.8, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX + px, eyeY + py, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderFruit(
  ctx: CanvasRenderingContext2D,
  type: FruitType,
  cx: number,
  cy: number
): void {
  ctx.save();
  ctx.translate(cx, cy);

  switch (type) {
    case 'cherry': {
      // Stems
      ctx.strokeStyle = '#ffb852';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4, 2);
      ctx.quadraticCurveTo(0, -6, 5, -8);
      ctx.moveTo(4, 3);
      ctx.quadraticCurveTo(3, -4, 5, -8);
      ctx.stroke();

      // Two cherries
      ctx.fillStyle = '#ff0000';
      ctx.beginPath();
      ctx.arc(-4.5, 4, 4.2, 0, Math.PI * 2);
      ctx.arc(4, 5, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Highlights
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6.5, 2.2, 2, 2);
      ctx.fillRect(2, 3.2, 2, 2);
      break;
    }

    case 'strawberry': {
      ctx.fillStyle = '#ff0000';
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.quadraticCurveTo(-8, 1, -6, -4);
      ctx.lineTo(6, -4);
      ctx.quadraticCurveTo(8, 1, 0, 8);
      ctx.fill();

      ctx.fillStyle = '#00ff00';
      ctx.fillRect(-4, -7, 8, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -1, 1.5, 1.5);
      ctx.fillRect(2, 0, 1.5, 1.5);
      ctx.fillRect(0, 3, 1.5, 1.5);
      break;
    }

    case 'orange': {
      ctx.fillStyle = '#ffb852';
      ctx.beginPath();
      ctx.arc(0, 1, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#00ff00';
      ctx.fillRect(-1, -8, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -2, 2, 2);
      break;
    }

    case 'apple': {
      ctx.fillStyle = '#ff2a2a';
      ctx.beginPath();
      ctx.arc(-2.5, 1, 5.2, 0, Math.PI * 2);
      ctx.arc(2.5, 1, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb852';
      ctx.fillRect(-1, -7, 2, 4);
      ctx.fillStyle = '#00ff00';
      ctx.fillRect(1, -7, 4, 2.5);
      break;
    }

    case 'melon': {
      ctx.fillStyle = '#00e676';
      ctx.beginPath();
      ctx.arc(0, 1, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#007a3d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo(4, 6);
      ctx.moveTo(4, -4);
      ctx.lineTo(-4, 6);
      ctx.stroke();
      break;
    }

    case 'galaxian': {
      ctx.fillStyle = '#ff0000';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(7, 4);
      ctx.lineTo(0, 1);
      ctx.lineTo(-7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffff00';
      ctx.fillRect(-2, -3, 4, 6);
      ctx.fillStyle = '#2121ff';
      ctx.fillRect(-6, 3, 12, 3);
      break;
    }

    case 'bell': {
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.arc(0, -1, 6, Math.PI, 0);
      ctx.lineTo(7, 5);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#00ffff';
      ctx.fillRect(-2, 5, 4, 2.5);
      break;
    }

    case 'key': {
      ctx.fillStyle = '#00ffff';
      ctx.beginPath();
      ctx.arc(0, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(0, -4, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, 0, 3, 8);
      ctx.fillRect(1.5, 3, 3, 2);
      ctx.fillRect(1.5, 6, 3, 2);
      break;
    }
  }

  ctx.restore();
}
