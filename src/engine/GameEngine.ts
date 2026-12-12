import {
  CellType,
  Direction,
  GameState,
  Ghost,
  GhostState,
  GhostType,
  PacMan,
  Position
} from '../types/game';
import {
  FRUIT_BY_LEVEL,
  FRUIT_SPAWN_TILE,
  GAME_CONFIG,
  GHOST_CONFIG,
  GHOST_HOUSE_CENTER_TILE,
  GHOST_HOUSE_EXIT_TILE,
  MAZE_LAYOUT,
  MODE_WAVES_FRAMES,
  NO_UP_TILES,
  PACMAN_START_TILE,
  TUNNEL_ROW,
  getLevelSettings,
  pixelToTile,
  tileToPixelCenter
} from '../config/gameConfig';
import { soundEngine } from './SoundEngine';

const DIRECTION_PRIORITY: Direction[] = [
  Direction.UP,
  Direction.LEFT,
  Direction.DOWN,
  Direction.RIGHT
];

const TURN_TOLERANCE = 5;

export class GameEngine {
  private gameState: GameState;
  private modeWaveIndex: number = 0;
  private modeWaveTimer: number = MODE_WAVES_FRAMES[0].duration;
  private dyingTimer: number = 0;
  private levelCompleteTimer: number = 0;
  private popupIdCounter: number = 1;
  private fruitSpawnedFirst: boolean = false;
  private fruitSpawnedSecond: boolean = false;

  constructor() {
    this.gameState = this.createInitialGameState();
  }

  private loadHighScore(): number {
    try {
      const saved = localStorage.getItem('pacman_highscore');
      const parsed = saved ? parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveHighScore(score: number): void {
    try {
      localStorage.setItem('pacman_highscore', String(score));
    } catch {
      // Ignore storage errors
    }
  }

  private createMazeCopy(): CellType[][] {
    return MAZE_LAYOUT.map(row => [...row]);
  }

  private countPellets(maze: CellType[][]): number {
    let count = 0;
    for (let y = 0; y < maze.length; y++) {
      for (let x = 0; x < maze[y].length; x++) {
        if (maze[y][x] === CellType.PELLET || maze[y][x] === CellType.POWER_PELLET) {
          count++;
        }
      }
    }
    return count;
  }

  private createPacMan(): PacMan {
    return {
      position: tileToPixelCenter(PACMAN_START_TILE.x, PACMAN_START_TILE.y),
      direction: Direction.NONE,
      facing: Direction.LEFT,
      nextDirection: Direction.NONE,
      mouthAngle: 0.25,
      mouthOpening: true,
      deathProgress: 0,
      isMoving: false
    };
  }

  private createGhosts(): Ghost[] {
    return (Object.keys(GHOST_CONFIG) as GhostType[]).map(id => {
      const cfg = GHOST_CONFIG[id];
      const isBlinky = id === GhostType.BLINKY;
      return {
        id,
        position: tileToPixelCenter(cfg.startTile.x, cfg.startTile.y),
        direction: isBlinky ? Direction.LEFT : Direction.DOWN,
        state: isBlinky ? GhostState.SCATTER : GhostState.IN_HOUSE,
        color: cfg.color,
        targetTile: { ...cfg.scatterTarget },
        scatterTarget: { ...cfg.scatterTarget },
        houseTimer: cfg.releaseDelayFrames,
        frightenedTimer: 0,
        isFlashing: false,
        bobDirection: isBlinky ? 1 : -1
      };
    });
  }

  private createInitialGameState(): GameState {
    const maze = this.createMazeCopy();
    const pelletsTotal = this.countPellets(maze);
    this.modeWaveIndex = 0;
    this.modeWaveTimer = MODE_WAVES_FRAMES[0].duration;
    this.dyingTimer = 0;
    this.levelCompleteTimer = 0;
    this.fruitSpawnedFirst = false;
    this.fruitSpawnedSecond = false;

    return {
      pacman: this.createPacMan(),
      ghosts: this.createGhosts(),
      maze,
      score: 0,
      highScore: this.loadHighScore(),
      lives: 3,
      level: 1,
      pelletsTotal,
      pelletsRemaining: pelletsTotal,
      powerPelletActive: false,
      powerPelletTimer: 0,
      gameStatus: 'READY',
      globalGhostMode: GhostState.SCATTER,
      ghostEatenCount: 0,
      activeFruit: null,
      collectedFruits: [],
      popups: [],
      levelFlashState: false,
      extraLifeAwarded: false,
      freezeTimer: 0,
      frameCount: 0,
      readyTimer: 0
    };
  }

  /**
   * Buffer a direction input from keyboard or touch controls.
   * Pressing a direction key while READY starts the game immediately.
   */
  public queueDirection(direction: Direction): void {
    if (direction === Direction.NONE) return;

    if (this.gameState.gameStatus === 'READY') {
      this.startGame();
    }

    if (this.gameState.gameStatus === 'PLAYING') {
      this.gameState.pacman.nextDirection = direction;
    }
  }

  public startGame(): void {
    if (this.gameState.gameStatus === 'READY') {
      this.gameState.gameStatus = 'PLAYING';
      this.gameState.readyTimer = 0;
      if (this.gameState.frameCount === 0) {
        soundEngine.playStart();
      }
    } else if (this.gameState.gameStatus === 'PAUSED') {
      this.gameState.gameStatus = 'PLAYING';
    }
  }

  /**
   * Reset to a fresh game, play the classic start jingle, and display READY!
   * briefly before gameplay begins (or immediately when a direction key is pressed).
   */
  public startFromTitleScreen(): void {
    this.restartGame();
    this.gameState.readyTimer = GAME_CONFIG.READY_DURATION_FRAMES;
    soundEngine.playStart();
  }

  public pauseGame(): void {
    if (this.gameState.gameStatus === 'PLAYING') {
      this.gameState.gameStatus = 'PAUSED';
    }
  }

  public resumeGame(): void {
    if (this.gameState.gameStatus === 'PAUSED') {
      this.gameState.gameStatus = 'PLAYING';
    }
  }

  public togglePause(): void {
    if (this.gameState.gameStatus === 'PLAYING') {
      this.pauseGame();
    } else if (this.gameState.gameStatus === 'PAUSED') {
      this.resumeGame();
    } else if (this.gameState.gameStatus === 'READY') {
      this.startGame();
    }
  }

  public restartGame(): void {
    this.gameState = this.createInitialGameState();
  }

  public getGameState(): GameState {
    return this.gameState;
  }

  /**
   * Advance the simulation by exactly one fixed 60Hz tick.
   */
  public step(inputDirection: Direction = Direction.NONE): GameState {
    if (inputDirection !== Direction.NONE) {
      this.queueDirection(inputDirection);
    }

    this.updatePopups();

    switch (this.gameState.gameStatus) {
      case 'READY':
        if (this.gameState.readyTimer > 0) {
          this.gameState.readyTimer--;
          if (this.gameState.readyTimer === 0) {
            this.gameState.gameStatus = 'PLAYING';
          }
        }
        return this.gameState;

      case 'PAUSED':
      case 'GAME_OVER':
        return this.gameState;

      case 'DYING':
        this.updateDyingState();
        return this.gameState;

      case 'LEVEL_COMPLETE':
        this.updateLevelCompleteState();
        return this.gameState;

      case 'PLAYING':
        break;
    }

    this.gameState.frameCount++;

    // Brief freeze frame when eating a ghost (like classic arcade)
    if (this.gameState.freezeTimer > 0) {
      this.gameState.freezeTimer--;
      // Still allow eaten eyes to return while paused briefly
      this.gameState.ghosts.forEach(ghost => {
        if (ghost.state === GhostState.EATEN || ghost.state === GhostState.ENTERING_HOUSE) {
          this.updateSingleGhost(ghost);
        }
      });
      return this.gameState;
    }

    this.updateGlobalGhostMode();
    this.updatePowerPelletTimer();
    this.updateFruitTimer();
    this.updatePacMan();
    this.updateGhosts();
    this.checkCollisions();
    this.checkFruitSpawning();
    this.checkLevelComplete();

    return this.gameState;
  }

  private updatePopups(): void {
    if (this.gameState.popups.length === 0) return;
    this.gameState.popups = this.gameState.popups
      .map(p => ({ ...p, timer: p.timer - 1 }))
      .filter(p => p.timer > 0);
  }

  private addPopup(text: string, position: Position, color: string): void {
    this.gameState.popups.push({
      id: this.popupIdCounter++,
      text,
      position: { ...position },
      timer: 50,
      color
    });
  }

  private updateDyingState(): void {
    this.dyingTimer++;
    this.gameState.pacman.deathProgress = Math.min(
      1,
      this.dyingTimer / GAME_CONFIG.DYING_DURATION_FRAMES
    );

    if (this.dyingTimer >= GAME_CONFIG.DYING_DURATION_FRAMES) {
      this.gameState.lives--;
      if (this.gameState.lives <= 0) {
        this.gameState.gameStatus = 'GAME_OVER';
      } else {
        this.resetEntitiesForNextLife();
        this.gameState.gameStatus = 'READY';
        this.gameState.readyTimer = GAME_CONFIG.READY_DURATION_FRAMES;
      }
    }
  }

  private updateLevelCompleteState(): void {
    this.levelCompleteTimer++;
    // Classic blue/white maze flash
    this.gameState.levelFlashState = Math.floor(this.levelCompleteTimer / 14) % 2 === 1;

    if (this.levelCompleteTimer >= GAME_CONFIG.LEVEL_COMPLETE_FRAMES) {
      this.advanceToNextLevel();
    }
  }

  private advanceToNextLevel(): void {
    this.gameState.level++;
    const maze = this.createMazeCopy();
    this.gameState.maze = maze;
    this.gameState.pelletsTotal = this.countPellets(maze);
    this.gameState.pelletsRemaining = this.gameState.pelletsTotal;
    this.gameState.levelFlashState = false;
    this.fruitSpawnedFirst = false;
    this.fruitSpawnedSecond = false;
    this.resetEntitiesForNextLife();
    this.gameState.gameStatus = 'READY';
    this.gameState.readyTimer = GAME_CONFIG.READY_DURATION_FRAMES;
  }

  private resetEntitiesForNextLife(): void {
    this.gameState.pacman = this.createPacMan();
    this.gameState.ghosts = this.createGhosts();
    this.gameState.powerPelletActive = false;
    this.gameState.powerPelletTimer = 0;
    this.gameState.ghostEatenCount = 0;
    this.gameState.activeFruit = null;
    this.gameState.freezeTimer = 0;
    this.modeWaveIndex = 0;
    this.modeWaveTimer = MODE_WAVES_FRAMES[0].duration;
    this.gameState.globalGhostMode = GhostState.SCATTER;
  }

  private updateGlobalGhostMode(): void {
    // Classic Pac-Man pauses the scatter/chase wave timer during frightened mode
    if (this.gameState.powerPelletActive) return;

    if (this.modeWaveTimer === Infinity) return;

    this.modeWaveTimer--;
    if (this.modeWaveTimer <= 0 && this.modeWaveIndex < MODE_WAVES_FRAMES.length - 1) {
      this.modeWaveIndex++;
      const nextWave = MODE_WAVES_FRAMES[this.modeWaveIndex];
      this.modeWaveTimer = nextWave.duration;
      const newMode =
        nextWave.mode === 'CHASE' ? GhostState.CHASE : GhostState.SCATTER;

      if (newMode !== this.gameState.globalGhostMode) {
        this.gameState.globalGhostMode = newMode;
        // Reverse active ghosts on mode transition
        this.gameState.ghosts.forEach(ghost => {
          if (ghost.state === GhostState.CHASE || ghost.state === GhostState.SCATTER) {
            ghost.state = newMode;
            ghost.direction = this.getOppositeDirection(ghost.direction);
          }
        });
      }
    }
  }

  private updatePowerPelletTimer(): void {
    if (!this.gameState.powerPelletActive) return;

    this.gameState.powerPelletTimer--;
    if (this.gameState.powerPelletTimer <= 0) {
      this.gameState.powerPelletActive = false;
      this.gameState.ghostEatenCount = 0;
    }

    this.gameState.ghosts.forEach(ghost => {
      if (ghost.state === GhostState.FRIGHTENED) {
        ghost.frightenedTimer--;
        if (ghost.frightenedTimer <= GAME_CONFIG.FLASH_DURATION_FRAMES) {
          ghost.isFlashing = Math.floor(ghost.frightenedTimer / 10) % 2 === 0;
        }
        if (ghost.frightenedTimer <= 0) {
          ghost.state = this.gameState.globalGhostMode;
          ghost.isFlashing = false;
        }
      }
    });
  }

  private updateFruitTimer(): void {
    if (!this.gameState.activeFruit) return;
    this.gameState.activeFruit.timer--;
    if (this.gameState.activeFruit.timer <= 0) {
      this.gameState.activeFruit = null;
    }
  }

  private checkFruitSpawning(): void {
    const eaten = this.gameState.pelletsTotal - this.gameState.pelletsRemaining;
    if (this.gameState.activeFruit) return;

    const shouldSpawn =
      (!this.fruitSpawnedFirst && eaten >= 70) ||
      (!this.fruitSpawnedSecond && eaten >= 170);

    if (shouldSpawn) {
      if (!this.fruitSpawnedFirst && eaten >= 70) {
        this.fruitSpawnedFirst = true;
      } else {
        this.fruitSpawnedSecond = true;
      }

      const fruitDef =
        FRUIT_BY_LEVEL[Math.min(this.gameState.level - 1, FRUIT_BY_LEVEL.length - 1)];
      this.gameState.activeFruit = {
        type: fruitDef.type,
        points: fruitDef.points,
        position: tileToPixelCenter(FRUIT_SPAWN_TILE.x, FRUIT_SPAWN_TILE.y),
        timer: GAME_CONFIG.FRUIT_DURATION_FRAMES
      };
    }
  }

  private updatePacMan(): void {
    const pacman = this.gameState.pacman;
    const speed = getLevelSettings(this.gameState.level).pacmanSpeed;
    const S = GAME_CONFIG.CELL_SIZE;
    const half = S / 2;

    // 1. Handle buffered direction change
    if (pacman.nextDirection !== Direction.NONE && pacman.nextDirection !== pacman.direction) {
      if (
        pacman.direction !== Direction.NONE &&
        pacman.nextDirection === this.getOppositeDirection(pacman.direction)
      ) {
        // Immediate 180-degree reversal anywhere in a corridor
        pacman.direction = pacman.nextDirection;
        pacman.facing = pacman.nextDirection;
        pacman.nextDirection = Direction.NONE;
      } else if (pacman.direction === Direction.NONE) {
        // Starting from standstill
        if (this.canPacManStartInDirection(pacman.position, pacman.nextDirection)) {
          const nearestCol = Math.round((pacman.position.x - half) / S);
          const nearestRow = Math.round((pacman.position.y - half) / S);
          if (this.isHorizontal(pacman.nextDirection)) {
            pacman.position.y = nearestRow * S + half;
          } else {
            pacman.position.x = nearestCol * S + half;
          }
          pacman.direction = pacman.nextDirection;
          pacman.facing = pacman.nextDirection;
          pacman.nextDirection = Direction.NONE;
        }
      } else {
        // Perpendicular 90-degree turn near tile center (cornering)
        const nearestCol = Math.round((pacman.position.x - half) / S);
        const nearestRow = Math.round((pacman.position.y - half) / S);
        const centerX = nearestCol * S + half;
        const centerY = nearestRow * S + half;

        const distAlongAxis = this.isHorizontal(pacman.direction)
          ? Math.abs(pacman.position.x - centerX)
          : Math.abs(pacman.position.y - centerY);

        if (distAlongAxis <= TURN_TOLERANCE) {
          const nextTile = this.getAdjacentTile(nearestCol, nearestRow, pacman.nextDirection);
          if (this.isWalkableForPacMan(nextTile.x, nextTile.y)) {
            pacman.position.x = centerX;
            pacman.position.y = centerY;
            pacman.direction = pacman.nextDirection;
            pacman.facing = pacman.nextDirection;
            pacman.nextDirection = Direction.NONE;
          }
        }
      }
    }

    // 2. Advance Pac-Man along current direction
    if (pacman.direction !== Direction.NONE) {
      const vec = this.directionToVector(pacman.direction);
      let nextX = pacman.position.x + vec.x * speed;
      let nextY = pacman.position.y + vec.y * speed;

      // Check wall stop at upcoming tile center
      const curCol = Math.round((pacman.position.x - half) / S);
      const curRow = Math.round((pacman.position.y - half) / S);
      const centerX = curCol * S + half;
      const centerY = curRow * S + half;

      // Only clamp to walls if inside maze bounds (not deep in wraparound edge)
      if (curCol >= 0 && curCol < GAME_CONFIG.MAZE_WIDTH) {
        const ahead = this.getAdjacentTile(curCol, curRow, pacman.direction);
        if (!this.isWalkableForPacMan(ahead.x, ahead.y)) {
          const crossedCenter =
            (pacman.direction === Direction.RIGHT &&
              pacman.position.x <= centerX &&
              nextX >= centerX) ||
            (pacman.direction === Direction.LEFT &&
              pacman.position.x >= centerX &&
              nextX <= centerX) ||
            (pacman.direction === Direction.DOWN &&
              pacman.position.y <= centerY &&
              nextY >= centerY) ||
            (pacman.direction === Direction.UP &&
              pacman.position.y >= centerY &&
              nextY <= centerY);

          if (crossedCenter) {
            nextX = centerX;
            nextY = centerY;
            pacman.direction = Direction.NONE;
            pacman.isMoving = false;
          }
        }
      }

      // Tunnel wraparound
      const maxPixelX = GAME_CONFIG.MAZE_WIDTH * S + half;
      if (nextX < -half) {
        nextX = maxPixelX;
      } else if (nextX > maxPixelX) {
        nextX = -half;
      }

      pacman.position.x = nextX;
      pacman.position.y = nextY;
      pacman.isMoving = pacman.direction !== Direction.NONE;
    } else {
      pacman.isMoving = false;
    }

    // 3. Animate Pac-Man mouth smoothly when moving
    if (pacman.isMoving) {
      const chompSpeed = 0.085;
      if (pacman.mouthOpening) {
        pacman.mouthAngle += chompSpeed;
        if (pacman.mouthAngle >= 0.72) {
          pacman.mouthAngle = 0.72;
          pacman.mouthOpening = false;
        }
      } else {
        pacman.mouthAngle -= chompSpeed;
        if (pacman.mouthAngle <= 0.06) {
          pacman.mouthAngle = 0.06;
          pacman.mouthOpening = true;
        }
      }
    }
  }

  private canPacManStartInDirection(pos: Position, dir: Direction): boolean {
    const S = GAME_CONFIG.CELL_SIZE;
    const half = S / 2;
    const vec = this.directionToVector(dir);

    // Works cleanly both at tile centers and half-tile start positions (e.g. x = 13.5)
    const probeX = pos.x + vec.x * (half + 2);
    const probeY = pos.y + vec.y * (half + 2);
    const tile = pixelToTile(probeX, probeY);
    return this.isWalkableForPacMan(tile.x, tile.y);
  }

  private updateGhosts(): void {
    for (const ghost of this.gameState.ghosts) {
      this.updateSingleGhost(ghost);
    }
  }

  private updateSingleGhost(ghost: Ghost): void {
    const settings = getLevelSettings(this.gameState.level);
    const S = GAME_CONFIG.CELL_SIZE;
    const half = S / 2;
    const houseCenter = tileToPixelCenter(
      GHOST_HOUSE_CENTER_TILE.x,
      GHOST_HOUSE_CENTER_TILE.y
    );
    const houseExit = tileToPixelCenter(GHOST_HOUSE_EXIT_TILE.x, GHOST_HOUSE_EXIT_TILE.y);

    // 1. Waiting inside ghost house
    if (ghost.state === GhostState.IN_HOUSE) {
      ghost.houseTimer--;
      const minY = houseCenter.y - 6;
      const maxY = houseCenter.y + 6;
      ghost.position.y += ghost.bobDirection * 0.6;
      if (ghost.position.y <= minY) {
        ghost.position.y = minY;
        ghost.bobDirection = 1;
        ghost.direction = Direction.DOWN;
      } else if (ghost.position.y >= maxY) {
        ghost.position.y = maxY;
        ghost.bobDirection = -1;
        ghost.direction = Direction.UP;
      }

      if (ghost.houseTimer <= 0) {
        ghost.state = GhostState.EXITING_HOUSE;
      }
      return;
    }

    // 2. Exiting ghost house through pink gate
    if (ghost.state === GhostState.EXITING_HOUSE) {
      const exitSpeed = settings.ghostSpeed * 0.8;
      if (Math.abs(ghost.position.x - houseCenter.x) > exitSpeed) {
        const moveRight = ghost.position.x < houseCenter.x;
        ghost.direction = moveRight ? Direction.RIGHT : Direction.LEFT;
        ghost.position.x += moveRight ? exitSpeed : -exitSpeed;
        // Gently align Y toward houseCenter.y while moving horizontally
        if (Math.abs(ghost.position.y - houseCenter.y) > 0.5) {
          ghost.position.y += Math.sign(houseCenter.y - ghost.position.y) * 0.6;
        } else {
          ghost.position.y = houseCenter.y;
        }
        return;
      }

      ghost.position.x = houseCenter.x;
      ghost.direction = Direction.UP;
      ghost.position.y -= exitSpeed;
      if (ghost.position.y <= houseExit.y) {
        ghost.position.y = houseExit.y;
        ghost.state = this.gameState.globalGhostMode;
        ghost.direction = Direction.LEFT;
      }
      return;
    }

    // 3. Eaten ghost entering back down through the gate
    if (ghost.state === GhostState.ENTERING_HOUSE) {
      ghost.position.x = houseCenter.x;
      ghost.direction = Direction.DOWN;
      ghost.position.y += settings.eatenSpeed;
      if (ghost.position.y >= houseCenter.y) {
        ghost.position.y = houseCenter.y;
        ghost.state = GhostState.EXITING_HOUSE;
        ghost.isFlashing = false;
        ghost.frightenedTimer = 0;
      }
      return;
    }

    // 4. Determine ghost speed
    const currentTile = pixelToTile(ghost.position.x, ghost.position.y);
    const inTunnel =
      currentTile.y === TUNNEL_ROW &&
      (currentTile.x <= 5 || currentTile.x >= GAME_CONFIG.MAZE_WIDTH - 6);

    let speed = settings.ghostSpeed;
    if (ghost.state === GhostState.EATEN) {
      speed = settings.eatenSpeed;
    } else if (inTunnel) {
      speed = settings.tunnelSpeed;
    } else if (ghost.state === GhostState.FRIGHTENED) {
      speed = settings.frightenedSpeed;
    } else if (
      ghost.id === GhostType.BLINKY &&
      this.gameState.pelletsRemaining <= settings.elroyDotsLeft
    ) {
      speed = settings.elroySpeed;
    }

    // Check if EATEN ghost arrived at the gate entrance above the ghost house
    if (
      ghost.state === GhostState.EATEN &&
      Math.abs(ghost.position.y - houseExit.y) <= 1 &&
      Math.abs(ghost.position.x - houseExit.x) <= speed
    ) {
      ghost.position.x = houseExit.x;
      ghost.position.y = houseExit.y;
      ghost.state = GhostState.ENTERING_HOUSE;
      return;
    }

    // 5. Update target tile for CHASE / SCATTER / EATEN
    this.updateGhostTargetTile(ghost);

    // 6. Move ghost and detect tile-center crossings
    const vec = this.directionToVector(ghost.direction);
    const prevX = ghost.position.x;
    const prevY = ghost.position.y;
    const nextX = prevX + vec.x * speed;
    const nextY = prevY + vec.y * speed;

    const crossed = this.getCrossedTileCenter(prevX, prevY, nextX, nextY, ghost.direction);

    if (
      crossed &&
      crossed.col >= 0 &&
      crossed.col < GAME_CONFIG.MAZE_WIDTH &&
      crossed.row >= 0 &&
      crossed.row < GAME_CONFIG.MAZE_HEIGHT
    ) {
      // Snap to exact tile center
      ghost.position.x = crossed.centerX;
      ghost.position.y = crossed.centerY;

      // Pick next direction at this intersection
      const nextDir = this.chooseGhostDirection(ghost, crossed.col, crossed.row);
      ghost.direction = nextDir;

      // Apply remaining sub-pixel step along newly chosen direction
      const nextVec = this.directionToVector(nextDir);
      ghost.position.x += nextVec.x * crossed.remainder;
      ghost.position.y += nextVec.y * crossed.remainder;
    } else {
      ghost.position.x = nextX;
      ghost.position.y = nextY;
    }

    // 7. Tunnel wraparound
    const maxPixelX = GAME_CONFIG.MAZE_WIDTH * S + half;
    if (ghost.position.x < -half) {
      ghost.position.x = maxPixelX;
    } else if (ghost.position.x > maxPixelX) {
      ghost.position.x = -half;
    }
  }

  private getCrossedTileCenter(
    prevX: number,
    prevY: number,
    nextX: number,
    nextY: number,
    dir: Direction
  ): { col: number; row: number; centerX: number; centerY: number; remainder: number } | null {
    const S = GAME_CONFIG.CELL_SIZE;
    const half = S / 2;

    if (dir === Direction.RIGHT) {
      const col = Math.floor((prevX - half) / S) + 1;
      const centerX = col * S + half;
      if (prevX < centerX && nextX >= centerX) {
        const row = Math.round((prevY - half) / S);
        return {
          col,
          row,
          centerX,
          centerY: row * S + half,
          remainder: nextX - centerX
        };
      }
    } else if (dir === Direction.LEFT) {
      const col = Math.ceil((prevX - half) / S) - 1;
      const centerX = col * S + half;
      if (prevX > centerX && nextX <= centerX) {
        const row = Math.round((prevY - half) / S);
        return {
          col,
          row,
          centerX,
          centerY: row * S + half,
          remainder: centerX - nextX
        };
      }
    } else if (dir === Direction.DOWN) {
      const row = Math.floor((prevY - half) / S) + 1;
      const centerY = row * S + half;
      if (prevY < centerY && nextY >= centerY) {
        const col = Math.round((prevX - half) / S);
        return {
          col,
          row,
          centerX: col * S + half,
          centerY,
          remainder: nextY - centerY
        };
      }
    } else if (dir === Direction.UP) {
      const row = Math.ceil((prevY - half) / S) - 1;
      const centerY = row * S + half;
      if (prevY > centerY && nextY <= centerY) {
        const col = Math.round((prevX - half) / S);
        return {
          col,
          row,
          centerX: col * S + half,
          centerY,
          remainder: centerY - nextY
        };
      }
    }

    return null;
  }

  private updateGhostTargetTile(ghost: Ghost): void {
    if (ghost.state === GhostState.EATEN) {
      ghost.targetTile = { x: GHOST_HOUSE_EXIT_TILE.x, y: GHOST_HOUSE_EXIT_TILE.y };
      return;
    }

    if (ghost.state === GhostState.SCATTER) {
      ghost.targetTile = { ...ghost.scatterTarget };
      return;
    }

    const pacTile = pixelToTile(
      this.gameState.pacman.position.x,
      this.gameState.pacman.position.y
    );
    const pacVec = this.directionToVector(this.gameState.pacman.facing);

    switch (ghost.id) {
      case GhostType.BLINKY:
        ghost.targetTile = { x: pacTile.x, y: pacTile.y };
        break;

      case GhostType.PINKY:
        ghost.targetTile = {
          x: pacTile.x + pacVec.x * 4,
          y: pacTile.y + pacVec.y * 4
        };
        break;

      case GhostType.INKY: {
        const blinky = this.gameState.ghosts.find(g => g.id === GhostType.BLINKY);
        const pivotX = pacTile.x + pacVec.x * 2;
        const pivotY = pacTile.y + pacVec.y * 2;
        if (blinky) {
          const blinkyTile = pixelToTile(blinky.position.x, blinky.position.y);
          ghost.targetTile = {
            x: pivotX + (pivotX - blinkyTile.x),
            y: pivotY + (pivotY - blinkyTile.y)
          };
        } else {
          ghost.targetTile = { x: pivotX, y: pivotY };
        }
        break;
      }

      case GhostType.CLYDE: {
        const clydeTile = pixelToTile(ghost.position.x, ghost.position.y);
        const distSq =
          Math.pow(clydeTile.x - pacTile.x, 2) + Math.pow(clydeTile.y - pacTile.y, 2);
        ghost.targetTile =
          distSq > 64 ? { x: pacTile.x, y: pacTile.y } : { ...ghost.scatterTarget };
        break;
      }
    }
  }

  private chooseGhostDirection(ghost: Ghost, col: number, row: number): Direction {
    const opposite = this.getOppositeDirection(ghost.direction);
    const isNoUpTile =
      (ghost.state === GhostState.CHASE || ghost.state === GhostState.SCATTER) &&
      NO_UP_TILES.some(t => t.x === col && t.y === row);

    const validDirs = DIRECTION_PRIORITY.filter(dir => {
      if (dir === opposite) return false;
      if (dir === Direction.UP && isNoUpTile) return false;
      const next = this.getAdjacentTile(col, row, dir);
      return this.isWalkableForGhost(next.x, next.y);
    });

    if (validDirs.length === 0) {
      // Fallback only if boxed in (should never happen in classic maze)
      if (this.isWalkableForGhost(
        this.getAdjacentTile(col, row, opposite).x,
        this.getAdjacentTile(col, row, opposite).y
      )) {
        return opposite;
      }
      return ghost.direction;
    }

    if (ghost.state === GhostState.FRIGHTENED) {
      return validDirs[Math.floor(Math.random() * validDirs.length)];
    }

    let bestDir = validDirs[0];
    let bestDistSq = Infinity;

    for (const dir of validDirs) {
      const next = this.getAdjacentTile(col, row, dir);
      const dx = next.x - ghost.targetTile.x;
      const dy = next.y - ghost.targetTile.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestDir = dir;
      }
    }

    return bestDir;
  }

  private checkCollisions(): void {
    const pacPos = this.gameState.pacman.position;
    const pacTile = pixelToTile(pacPos.x, pacPos.y);

    // 1. Pellet / Power Pellet collection
    if (
      pacTile.x >= 0 &&
      pacTile.x < GAME_CONFIG.MAZE_WIDTH &&
      pacTile.y >= 0 &&
      pacTile.y < GAME_CONFIG.MAZE_HEIGHT
    ) {
      const tileCenter = tileToPixelCenter(pacTile.x, pacTile.y);
      const nearCenter =
        Math.abs(pacPos.x - tileCenter.x) < GAME_CONFIG.CELL_SIZE * 0.45 &&
        Math.abs(pacPos.y - tileCenter.y) < GAME_CONFIG.CELL_SIZE * 0.45;

      if (nearCenter) {
        const cell = this.gameState.maze[pacTile.y][pacTile.x];
        if (cell === CellType.PELLET) {
          this.gameState.maze[pacTile.y][pacTile.x] = CellType.EMPTY;
          this.addScore(GAME_CONFIG.POINTS_PELLET);
          this.gameState.pelletsRemaining--;
          soundEngine.playChomp();
        } else if (cell === CellType.POWER_PELLET) {
          this.gameState.maze[pacTile.y][pacTile.x] = CellType.EMPTY;
          this.addScore(GAME_CONFIG.POINTS_POWER_PELLET);
          this.gameState.pelletsRemaining--;
          this.activatePowerPellet();
          soundEngine.playPowerPellet();
        }
      }
    }

    // 2. Fruit collection
    if (this.gameState.activeFruit) {
      const fruit = this.gameState.activeFruit;
      const dx = pacPos.x - fruit.position.x;
      const dy = pacPos.y - fruit.position.y;
      if (dx * dx + dy * dy < Math.pow(GAME_CONFIG.CELL_SIZE * 0.75, 2)) {
        this.addScore(fruit.points);
        this.gameState.collectedFruits.push(fruit.type);
        this.addPopup(String(fruit.points), fruit.position, '#ffb8ff');
        this.gameState.activeFruit = null;
        soundEngine.playFruit();
      }
    }

    // 3. Ghost collisions
    const hitRadiusSq = Math.pow(GAME_CONFIG.CELL_SIZE * 0.65, 2);
    for (const ghost of this.gameState.ghosts) {
      if (
        ghost.state === GhostState.EATEN ||
        ghost.state === GhostState.ENTERING_HOUSE ||
        ghost.state === GhostState.IN_HOUSE
      ) {
        continue;
      }

      const dx = pacPos.x - ghost.position.x;
      const dy = pacPos.y - ghost.position.y;
      if (dx * dx + dy * dy < hitRadiusSq) {
        if (ghost.state === GhostState.FRIGHTENED) {
          ghost.state = GhostState.EATEN;
          ghost.isFlashing = false;
          const points =
            GAME_CONFIG.POINTS_GHOST_BASE * Math.pow(2, this.gameState.ghostEatenCount);
          this.gameState.ghostEatenCount++;
          this.addScore(points);
          this.addPopup(String(points), ghost.position, '#00ffff');
          this.gameState.freezeTimer = GAME_CONFIG.GHOST_EAT_FREEZE_FRAMES;
          soundEngine.playEatGhost();
        } else {
          // Pac-Man caught!
          this.gameState.gameStatus = 'DYING';
          this.dyingTimer = 0;
          this.gameState.pacman.deathProgress = 0;
          soundEngine.playDeath();
          return;
        }
      }
    }
  }

  private activatePowerPellet(): void {
    const duration = getLevelSettings(this.gameState.level).frightenedFrames;
    this.gameState.powerPelletActive = true;
    this.gameState.powerPelletTimer = duration;
    this.gameState.ghostEatenCount = 0;

    this.gameState.ghosts.forEach(ghost => {
      if (ghost.state === GhostState.CHASE || ghost.state === GhostState.SCATTER) {
        ghost.state = GhostState.FRIGHTENED;
        ghost.frightenedTimer = duration;
        ghost.isFlashing = false;
        ghost.direction = this.getOppositeDirection(ghost.direction);
      } else if (ghost.state === GhostState.FRIGHTENED) {
        ghost.frightenedTimer = duration;
        ghost.isFlashing = false;
      }
    });
  }

  private addScore(points: number): void {
    this.gameState.score += points;

    if (
      !this.gameState.extraLifeAwarded &&
      this.gameState.score >= GAME_CONFIG.EXTRA_LIFE_SCORE
    ) {
      this.gameState.extraLifeAwarded = true;
      this.gameState.lives++;
      soundEngine.playExtraLife();
    }

    if (this.gameState.score > this.gameState.highScore) {
      this.gameState.highScore = this.gameState.score;
      this.saveHighScore(this.gameState.highScore);
    }
  }

  private checkLevelComplete(): void {
    if (
      this.gameState.pelletsRemaining <= 0 &&
      this.gameState.gameStatus === 'PLAYING'
    ) {
      this.gameState.gameStatus = 'LEVEL_COMPLETE';
      this.levelCompleteTimer = 0;
      this.gameState.activeFruit = null;
      this.gameState.powerPelletActive = false;
    }
  }

  private isWalkableForPacMan(col: number, row: number): boolean {
    if (row === TUNNEL_ROW && (col < 0 || col >= GAME_CONFIG.MAZE_WIDTH)) {
      return true;
    }
    if (col < 0 || col >= GAME_CONFIG.MAZE_WIDTH || row < 0 || row >= GAME_CONFIG.MAZE_HEIGHT) {
      return false;
    }
    const cell = this.gameState.maze[row][col];
    return (
      cell !== CellType.WALL &&
      cell !== CellType.VOID &&
      cell !== CellType.GHOST_DOOR &&
      cell !== CellType.GHOST_HOUSE
    );
  }

  private isWalkableForGhost(col: number, row: number): boolean {
    if (row === TUNNEL_ROW && (col < 0 || col >= GAME_CONFIG.MAZE_WIDTH)) {
      return true;
    }
    if (col < 0 || col >= GAME_CONFIG.MAZE_WIDTH || row < 0 || row >= GAME_CONFIG.MAZE_HEIGHT) {
      return false;
    }
    const cell = this.gameState.maze[row][col];
    return (
      cell !== CellType.WALL &&
      cell !== CellType.VOID &&
      cell !== CellType.GHOST_DOOR &&
      cell !== CellType.GHOST_HOUSE
    );
  }

  private getAdjacentTile(col: number, row: number, dir: Direction): Position {
    const v = this.directionToVector(dir);
    return { x: col + v.x, y: row + v.y };
  }

  private directionToVector(dir: Direction): Position {
    switch (dir) {
      case Direction.UP:
        return { x: 0, y: -1 };
      case Direction.DOWN:
        return { x: 0, y: 1 };
      case Direction.LEFT:
        return { x: -1, y: 0 };
      case Direction.RIGHT:
        return { x: 1, y: 0 };
      default:
        return { x: 0, y: 0 };
    }
  }

  private isHorizontal(dir: Direction): boolean {
    return dir === Direction.LEFT || dir === Direction.RIGHT;
  }

  private getOppositeDirection(dir: Direction): Direction {
    switch (dir) {
      case Direction.UP:
        return Direction.DOWN;
      case Direction.DOWN:
        return Direction.UP;
      case Direction.LEFT:
        return Direction.RIGHT;
      case Direction.RIGHT:
        return Direction.LEFT;
      default:
        return Direction.NONE;
    }
  }
}
