# ᗧ · · · PAC-MAN · · · ᗣ ᗣ ᗣ ᗣ

> **Classic 1980s Arcade Edition** — built cleanly with React, TypeScript, and HTML5 Canvas.

```text
  ================================================
     1UP              HIGH SCORE          LEVEL
    00000               00000               1
  ================================================
     ᗧ  ·  ·  ·  ·  ·  ●  ·  ·  ·  🍒  ·  ᗣ  ᗣ
  ================================================
```

A faithful, glitch-free recreation of the classic arcade **Pac-Man** with crisp vector-drawn maze borders, authentic ghost personalities, smooth 60 Hz tile-center movement, and synthesized Web Audio sound effects.

---

## 🕹️ Classic Arcade Features

- **Authentic 28×31 Maze** — 240 pellets + 4 power pellets (`244` total dots), seamless rounded cobalt-blue walls, pink ghost-house gate, and side wraparound tunnels.
- **Smooth Tile-Center Controls** — Fixed-timestep 60 Hz physics with buffered 90° cornering, instant 180° corridor reversals, and clean wall clamping.
- **The Original Four Ghosts** — Each ghost uses its classic arcade targeting and Scatter/Chase wave schedule:
  - 🔴 **Blinky** *(Shadow)* — Relentlessly targets Pac-Man's current tile and speeds up in Cruise Elroy mode as dots run low.
  - 🌸 **Pinky** *(Speedy)* — Ambushes 4 tiles ahead of Pac-Man's facing direction.
  - 🩵 **Inky** *(Bashful)* — Flanks using a doubled vector from Blinky through 2 tiles ahead of Pac-Man.
  - 🟠 **Clyde** *(Pokey)* — Chases when far away, retreats to his bottom-left corner when within 8 tiles.
- **Retro Arcade Polish** — Bonus fruit appearances (at 70 and 170 dots eaten), floating score popups, level-clear maze flashing, Pac-Man peel-away death animation, `localStorage` high score, and synthesized Web Audio SFX.

---

## 🎮 Controls

| Action | Keyboard | Touch |
| :--- | :--- | :--- |
| **Move** | `↑` `↓` `←` `→` or `W` `A` `S` `D` | Swipe maze or on-screen D-pad |
| **Start / Pause** | `Space` or `P` | — |
| **Restart** | `R` (or `Enter` on Game Over) | `PLAY AGAIN` button |
| **Sound On / Off** | `M` | `SFX` / `MUTE` button |

---

## 🏆 Scoring Table

| Item | Points |
| :--- | :---: |
| **Pellet** (`·`) | `10` |
| **Power Pellet** (`●`) | `50` |
| **Frightened Ghosts** (1st → 4th per pellet) | `200` → `400` → `800` → `1,600` |
| **Cherry** *(Level 1)* | `100` |
| **Strawberry** *(Level 2)* | `300` |
| **Orange** *(Levels 3–4)* | `500` |
| **Apple** *(Levels 5–6)* | `700` |
| **Melon** *(Levels 7–8)* | `1,000` |
| **Galaxian** *(Levels 9–10)* | `2,000` |
| **Bell** *(Levels 11–12)* | `3,000` |
| **Key** *(Level 13+)* | `5,000` |
| **Extra Life** | Awarded at `10,000` pts |

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev
# (or: npm start)

# Run unit tests
npm test -- --watchAll=false

# Build for production
npm run build
```

---

## 📁 Project Structure

```text
src/
├── components/
│   ├── GameRenderer.tsx   # High-DPI Canvas maze, Pac-Man, ghosts, and fruit sprites
│   └── GameUI.tsx         # 1UP / High Score header, lives & fruit bar, touch D-pad
├── config/
│   └── gameConfig.ts      # 28x31 maze layout, speeds, fruit table, Scatter/Chase waves
├── engine/
│   ├── GameEngine.ts      # Fixed-timestep simulation, ghost AI, and collision logic
│   ├── GameEngine.test.ts # Unit tests for movement, ghost house, scoring, and levels
│   └── SoundEngine.ts     # Web Audio API retro arcade sound synthesizer
├── types/
│   └── game.ts            # Core entities, states, and maze cell types
├── App.tsx                # 60Hz animation loop, keyboard & swipe input, cabinet shell
├── App.css                # Classic arcade cabinet layout and responsive styles
└── index.tsx              # React entry point
```

---

```text
          INSERT COIN  ·  READY!  ·  WAKA WAKA WAKA
```
