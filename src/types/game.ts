export interface Position {
  x: number;
  y: number;
}

export enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
  NONE = 'NONE'
}

export enum CellType {
  EMPTY = 0,
  WALL = 1,
  PELLET = 2,
  POWER_PELLET = 3,
  GHOST_HOUSE = 4,
  GHOST_DOOR = 5,
  TUNNEL = 6,
  VOID = 7
}

export enum GhostState {
  IN_HOUSE = 'IN_HOUSE',
  EXITING_HOUSE = 'EXITING_HOUSE',
  ENTERING_HOUSE = 'ENTERING_HOUSE',
  CHASE = 'CHASE',
  SCATTER = 'SCATTER',
  FRIGHTENED = 'FRIGHTENED',
  EATEN = 'EATEN'
}

export enum GhostType {
  BLINKY = 'BLINKY',
  PINKY = 'PINKY',
  INKY = 'INKY',
  CLYDE = 'CLYDE'
}

export type FruitType =
  | 'cherry'
  | 'strawberry'
  | 'orange'
  | 'apple'
  | 'melon'
  | 'galaxian'
  | 'bell'
  | 'key';

export interface FruitBonus {
  type: FruitType;
  points: number;
  position: Position;
  timer: number;
}

export interface ScorePopup {
  id: number;
  text: string;
  position: Position;
  timer: number;
  color: string;
}

export interface Ghost {
  id: GhostType;
  position: Position;
  direction: Direction;
  state: GhostState;
  color: string;
  targetTile: Position;
  scatterTarget: Position;
  houseTimer: number;
  frightenedTimer: number;
  isFlashing: boolean;
  bobDirection: 1 | -1;
}

export interface PacMan {
  position: Position;
  direction: Direction;
  facing: Direction;
  nextDirection: Direction;
  mouthAngle: number;
  mouthOpening: boolean;
  deathProgress: number;
  isMoving: boolean;
}

export type GameStatus =
  | 'READY'
  | 'PLAYING'
  | 'PAUSED'
  | 'DYING'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

export interface GameState {
  pacman: PacMan;
  ghosts: Ghost[];
  maze: CellType[][];
  score: number;
  highScore: number;
  lives: number;
  level: number;
  pelletsTotal: number;
  pelletsRemaining: number;
  powerPelletActive: boolean;
  powerPelletTimer: number;
  gameStatus: GameStatus;
  globalGhostMode: GhostState.CHASE | GhostState.SCATTER;
  ghostEatenCount: number;
  activeFruit: FruitBonus | null;
  collectedFruits: FruitType[];
  popups: ScorePopup[];
  levelFlashState: boolean;
  extraLifeAwarded: boolean;
  freezeTimer: number;
  frameCount: number;
  readyTimer: number;
}
