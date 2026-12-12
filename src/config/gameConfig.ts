import { CellType, FruitType, GhostType, Position } from '../types/game';

export const GAME_CONFIG = {
  MAZE_WIDTH: 28,
  MAZE_HEIGHT: 31,
  CELL_SIZE: 24,
  FPS: 60,
  BASE_SPEED: 2.0, // Pixels per frame at 100% speed (24px / 12 frames per tile)
  POINTS_PELLET: 10,
  POINTS_POWER_PELLET: 50,
  POINTS_GHOST_BASE: 200,
  EXTRA_LIFE_SCORE: 10000,
  FRUIT_DURATION_FRAMES: 540, // 9 seconds at 60fps
  READY_DURATION_FRAMES: 110,
  DYING_DURATION_FRAMES: 90,
  LEVEL_COMPLETE_FRAMES: 130,
  GHOST_EAT_FREEZE_FRAMES: 32,
  FLASH_DURATION_FRAMES: 120
};

/**
 * Classic 28x31 arcade Pac-Man maze layout (240 pellets + 4 power pellets = 244 dots)
 * 0 = empty, 1 = wall, 2 = pellet, 3 = power pellet,
 * 4 = ghost house, 5 = ghost gate, 6 = tunnel, 7 = void outside border
 */
export const MAZE_LAYOUT: CellType[][] = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
  [1,3,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,3,1],
  [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,2,1],
  [1,2,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,2,1],
  [1,2,2,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,2,2,1],
  [1,1,1,1,1,1,2,1,1,1,1,1,0,1,1,0,1,1,1,1,1,2,1,1,1,1,1,1],
  [7,7,7,7,7,1,2,1,1,1,1,1,0,1,1,0,1,1,1,1,1,2,1,7,7,7,7,7],
  [7,7,7,7,7,1,2,1,1,0,0,0,0,0,0,0,0,0,0,1,1,2,1,7,7,7,7,7],
  [7,7,7,7,7,1,2,1,1,0,1,1,1,5,5,1,1,1,0,1,1,2,1,7,7,7,7,7],
  [1,1,1,1,1,1,2,1,1,0,1,4,4,4,4,4,4,1,0,1,1,2,1,1,1,1,1,1],
  [6,6,6,6,6,6,2,0,0,0,1,4,4,4,4,4,4,1,0,0,0,2,6,6,6,6,6,6],
  [1,1,1,1,1,1,2,1,1,0,1,4,4,4,4,4,4,1,0,1,1,2,1,1,1,1,1,1],
  [7,7,7,7,7,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,7,7,7,7,7],
  [7,7,7,7,7,1,2,1,1,0,0,0,0,0,0,0,0,0,0,1,1,2,1,7,7,7,7,7],
  [7,7,7,7,7,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,7,7,7,7,7],
  [1,1,1,1,1,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,1,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
  [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
  [1,3,2,2,1,1,2,2,2,2,2,2,2,0,0,2,2,2,2,2,2,2,1,1,2,2,3,1],
  [1,1,1,2,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,2,1,1,1],
  [1,1,1,2,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,2,1,1,1],
  [1,2,2,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,2,2,1],
  [1,2,1,1,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,1,1,2,1],
  [1,2,1,1,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,1,1,2,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

export const PACMAN_START_TILE: Position = { x: 13.5, y: 23 };
export const GHOST_HOUSE_EXIT_TILE: Position = { x: 13.5, y: 11 };
export const GHOST_HOUSE_CENTER_TILE: Position = { x: 13.5, y: 14 };
export const FRUIT_SPAWN_TILE: Position = { x: 13.5, y: 17 };
export const TUNNEL_ROW = 14;

/**
 * Tiles where classic Pac-Man ghosts are prohibited from turning UP in Chase/Scatter mode
 */
export const NO_UP_TILES: Array<{ x: number; y: number }> = [
  { x: 12, y: 11 },
  { x: 15, y: 11 },
  { x: 12, y: 23 },
  { x: 15, y: 23 }
];

export const GHOST_CONFIG: Record<
  GhostType,
  {
    startTile: Position;
    scatterTarget: Position;
    color: string;
    releaseDelayFrames: number;
  }
> = {
  [GhostType.BLINKY]: {
    startTile: { x: 13.5, y: 11 },
    scatterTarget: { x: 25, y: -3 },
    color: '#ff0000',
    releaseDelayFrames: 0
  },
  [GhostType.PINKY]: {
    startTile: { x: 13.5, y: 14 },
    scatterTarget: { x: 2, y: -3 },
    color: '#ffb8ff',
    releaseDelayFrames: 30
  },
  [GhostType.INKY]: {
    startTile: { x: 11.5, y: 14 },
    scatterTarget: { x: 27, y: 31 },
    color: '#00ffff',
    releaseDelayFrames: 180
  },
  [GhostType.CLYDE]: {
    startTile: { x: 15.5, y: 14 },
    scatterTarget: { x: 0, y: 31 },
    color: '#ffb852',
    releaseDelayFrames: 360
  }
};

export const FRUIT_BY_LEVEL: Array<{ type: FruitType; points: number }> = [
  { type: 'cherry', points: 100 },
  { type: 'strawberry', points: 300 },
  { type: 'orange', points: 500 },
  { type: 'orange', points: 500 },
  { type: 'apple', points: 700 },
  { type: 'apple', points: 700 },
  { type: 'melon', points: 1000 },
  { type: 'melon', points: 1000 },
  { type: 'galaxian', points: 2000 },
  { type: 'galaxian', points: 2000 },
  { type: 'bell', points: 3000 },
  { type: 'bell', points: 3000 },
  { type: 'key', points: 5000 }
];

export interface LevelSettings {
  pacmanSpeed: number;
  ghostSpeed: number;
  frightenedSpeed: number;
  tunnelSpeed: number;
  eatenSpeed: number;
  frightenedFrames: number;
  elroyDotsLeft: number;
  elroySpeed: number;
}

export function getLevelSettings(level: number): LevelSettings {
  const base = GAME_CONFIG.BASE_SPEED;
  if (level === 1) {
    return {
      pacmanSpeed: base * 0.9,
      ghostSpeed: base * 0.82,
      frightenedSpeed: base * 0.52,
      tunnelSpeed: base * 0.45,
      eatenSpeed: base * 1.8,
      frightenedFrames: 360, // 6 seconds
      elroyDotsLeft: 20,
      elroySpeed: base * 0.88
    };
  }
  if (level <= 4) {
    return {
      pacmanSpeed: base * 0.98,
      ghostSpeed: base * 0.92,
      frightenedSpeed: base * 0.58,
      tunnelSpeed: base * 0.5,
      eatenSpeed: base * 1.9,
      frightenedFrames: Math.max(180, 360 - (level - 1) * 60),
      elroyDotsLeft: 30,
      elroySpeed: base * 0.96
    };
  }
  return {
    pacmanSpeed: base * 1.04,
    ghostSpeed: base * 1.0,
    frightenedSpeed: base * 0.62,
    tunnelSpeed: base * 0.55,
    eatenSpeed: base * 2.0,
    frightenedFrames: Math.max(90, 200 - (level - 5) * 20),
    elroyDotsLeft: 40,
    elroySpeed: base * 1.04
  };
}

/**
 * Scatter/Chase wave durations in frames (60fps)
 */
export const MODE_WAVES_FRAMES: Array<{
  mode: 'SCATTER' | 'CHASE';
  duration: number;
}> = [
  { mode: 'SCATTER', duration: 7 * 60 },
  { mode: 'CHASE', duration: 20 * 60 },
  { mode: 'SCATTER', duration: 7 * 60 },
  { mode: 'CHASE', duration: 20 * 60 },
  { mode: 'SCATTER', duration: 5 * 60 },
  { mode: 'CHASE', duration: 20 * 60 },
  { mode: 'SCATTER', duration: 5 * 60 },
  { mode: 'CHASE', duration: Infinity }
];

export function tileToPixelCenter(tileX: number, tileY: number): Position {
  return {
    x: tileX * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.CELL_SIZE / 2,
    y: tileY * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.CELL_SIZE / 2
  };
}

export function pixelToTile(pixelX: number, pixelY: number): Position {
  return {
    x: Math.floor(pixelX / GAME_CONFIG.CELL_SIZE),
    y: Math.floor(pixelY / GAME_CONFIG.CELL_SIZE)
  };
}
