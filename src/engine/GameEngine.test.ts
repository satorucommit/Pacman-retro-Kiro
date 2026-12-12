import { GameEngine } from './GameEngine';
import {
  GAME_CONFIG,
  MAZE_LAYOUT,
  TUNNEL_ROW,
  tileToPixelCenter
} from '../config/gameConfig';
import { CellType, Direction, GhostState, GhostType } from '../types/game';

declare const describe: (name: string, fn: () => void) => void;
declare const beforeEach: (fn: () => void) => void;
declare const test: (name: string, fn: () => void) => void;
declare const expect: (actual: unknown) => {
  toBe(expected: unknown): void;
  toBeGreaterThan(expected: number): void;
  toBeGreaterThanOrEqual(expected: number): void;
  toBeLessThan(expected: number): void;
  not: {
    toBe(expected: unknown): void;
  };
};

describe('Classic Pac-Man GameEngine', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('initializes classic 28x31 maze with 244 total pellets', () => {
    expect(MAZE_LAYOUT.length).toBe(31);
    MAZE_LAYOUT.forEach(row => {
      expect(row.length).toBe(28);
    });

    const engine = new GameEngine();
    const state = engine.getGameState();
    expect(state.pelletsTotal).toBe(244);
    expect(state.pelletsRemaining).toBe(244);
    expect(state.lives).toBe(3);
    expect(state.level).toBe(1);
    expect(state.gameStatus).toBe('READY');
  });

  test('Pac-Man moves cleanly, eats pellets, and stops at walls without clipping', () => {
    const engine = new GameEngine();
    engine.queueDirection(Direction.LEFT);

    const startX = engine.getGameState().pacman.position.x;
    const startY = engine.getGameState().pacman.position.y;

    for (let i = 0; i < 60; i++) {
      engine.step();
    }

    const state = engine.getGameState();
    expect(state.gameStatus).toBe('PLAYING');
    expect(state.pacman.position.x).toBeLessThan(startX);
    expect(state.pacman.position.y).toBe(startY);
    expect(state.score).toBeGreaterThan(0);
    expect(state.pelletsRemaining).toBeLessThan(244);

    // Keep moving left until hitting the wall at col 6/7 boundary (col 6 is open, col 5 is wall? Row 23 col 4..5 is wall!)
    for (let i = 0; i < 200; i++) {
      engine.step();
    }
    const stoppedState = engine.getGameState();
    expect(stoppedState.pacman.direction).toBe(Direction.NONE);
    expect(stoppedState.pacman.isMoving).toBe(false);
    // Col 6 center = 6 * 24 + 12 = 156
    expect(stoppedState.pacman.position.x).toBe(6 * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.CELL_SIZE / 2);
  });

  test('Pac-Man buffers 90-degree corner turns cleanly', () => {
    const engine = new GameEngine();
    engine.queueDirection(Direction.LEFT);

    // Move left from x=13.5 toward col 9 (row 23 -> col 9 can go DOWN to row 24..26!)
    // Queue DOWN early; Pac-Man should turn DOWN at col 9 center
    for (let i = 0; i < 30; i++) {
      engine.step();
    }
    engine.queueDirection(Direction.DOWN);

    for (let i = 0; i < 80; i++) {
      engine.step();
    }

    const pac = engine.getGameState().pacman;
    // Pac-Man should have turned down onto col 9 and moved below row 23
    expect(pac.position.x).toBe(9 * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.CELL_SIZE / 2);
    expect(pac.position.y).toBeGreaterThan(23 * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.CELL_SIZE / 2);
  });

  test('Pac-Man wraps smoothly through side tunnel', () => {
    const engine = new GameEngine();
    engine.startGame();
    const state = engine.getGameState();
    // Place Pac-Man at left end of tunnel moving LEFT
    state.pacman.position = tileToPixelCenter(1, TUNNEL_ROW);
    state.pacman.direction = Direction.LEFT;
    state.pacman.facing = Direction.LEFT;

    for (let i = 0; i < 40; i++) {
      engine.step();
    }

    // Should have wrapped to right side of maze
    expect(state.pacman.position.x).toBeGreaterThan(20 * GAME_CONFIG.CELL_SIZE);
    expect(state.pacman.position.y).toBe(
      TUNNEL_ROW * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.CELL_SIZE / 2
    );
  });

  test('Ghosts exit the ghost house cleanly without getting stuck', () => {
    const engine = new GameEngine();
    engine.startGame();

    // Advance 520 frames (~8.6 seconds) so all 4 ghosts release and roam
    for (let i = 0; i < 520; i++) {
      engine.step();
    }

    const ghosts = engine.getGameState().ghosts;
    ghosts.forEach(ghost => {
      expect(ghost.state).not.toBe(GhostState.IN_HOUSE);
      expect(ghost.state).not.toBe(GhostState.EXITING_HOUSE);
      // Outside the ghost house (row 13..15) or roaming maze
      expect(ghost.position.x).toBeGreaterThan(0);
      expect(ghost.position.x).toBeLessThan(GAME_CONFIG.MAZE_WIDTH * GAME_CONFIG.CELL_SIZE);
    });
  });

  test('Power pellet makes ghosts frightened and eating a ghost awards escalating points and returns eyes to house', () => {
    const engine = new GameEngine();
    engine.startGame();
    const state = engine.getGameState();

    // Place Pac-Man just right of power pellet (1, 3) moving LEFT,
    // and Blinky at (1, 2) moving UP so when power pellet activates,
    // Blinky reverses DOWN into Pac-Man and gets eaten.
    state.pacman.position = tileToPixelCenter(1.4, 3);
    state.pacman.direction = Direction.LEFT;
    state.pacman.facing = Direction.LEFT;

    const blinky = state.ghosts.find(g => g.id === GhostType.BLINKY)!;
    blinky.position = tileToPixelCenter(1, 2);
    blinky.state = GhostState.CHASE;
    blinky.direction = Direction.UP;

    for (let i = 0; i < 45; i++) {
      engine.step();
    }

    const updatedBlinkyState: GhostState =
      engine.getGameState().ghosts.find(g => g.id === GhostType.BLINKY)!.state;

    // Power pellet (50) + first ghost (200) = 250+
    expect(state.score).toBeGreaterThanOrEqual(250);
    expect(
      updatedBlinkyState === GhostState.EATEN ||
        updatedBlinkyState === GhostState.ENTERING_HOUSE ||
        updatedBlinkyState === GhostState.EXITING_HOUSE
    ).toBe(true);
  });

  test('Pac-Man death loses only ONE life and transitions to READY or GAME_OVER', () => {
    const engine = new GameEngine();
    engine.startGame();
    const state = engine.getGameState();

    const blinky = state.ghosts.find(g => g.id === GhostType.BLINKY)!;
    blinky.position = { ...state.pacman.position };
    blinky.state = GhostState.CHASE;

    engine.step();
    expect(state.gameStatus).toBe('DYING');
    expect(state.lives).toBe(3);

    // Step through full dying animation
    for (let i = 0; i < GAME_CONFIG.DYING_DURATION_FRAMES + 2; i++) {
      engine.step();
    }

    expect(state.lives).toBe(2);
    expect(state.gameStatus).toBe('READY');
  });

  test('Clearing last pellet triggers LEVEL_COMPLETE and advances to level 2', () => {
    const engine = new GameEngine();
    engine.startGame();
    const state = engine.getGameState();

    // Clear all pellets except (12, 23) right next to Pac-Man
    for (let y = 0; y < state.maze.length; y++) {
      for (let x = 0; x < state.maze[y].length; x++) {
        if (state.maze[y][x] === CellType.PELLET || state.maze[y][x] === CellType.POWER_PELLET) {
          state.maze[y][x] = CellType.EMPTY;
        }
      }
    }
    state.maze[23][12] = CellType.PELLET;
    state.pelletsRemaining = 1;

    engine.queueDirection(Direction.LEFT);
    for (let i = 0; i < 20; i++) {
      engine.step();
    }

    expect(state.gameStatus).toBe('LEVEL_COMPLETE');

    for (let i = 0; i < GAME_CONFIG.LEVEL_COMPLETE_FRAMES + 5; i++) {
      engine.step();
    }

    expect(state.level).toBe(2);
    expect(state.pelletsRemaining).toBe(244);
    expect(state.gameStatus).toBe('READY');
  });

  test('startFromTitleScreen resets state into READY countdown then enters PLAYING', () => {
    const engine = new GameEngine();
    engine.startFromTitleScreen();

    expect(engine.getGameState().gameStatus).toBe('READY');
    expect(engine.getGameState().readyTimer).toBe(GAME_CONFIG.READY_DURATION_FRAMES);

    for (let i = 0; i < GAME_CONFIG.READY_DURATION_FRAMES; i++) {
      engine.step();
    }

    expect(engine.getGameState().gameStatus).toBe('PLAYING');
  });
});
