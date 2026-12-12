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

A faithful, glitch-free recreation of the classic arcade **Pac-Man** with an authentic 1980s title/attract screen, crisp vector-drawn maze borders, classic ghost personalities, smooth 60 Hz tile-center movement, and synthesized Web Audio sound effects.

---

## 🕹️ Classic Arcade Features

- **Classic Title / Attract Screen** — Features the iconic `CHARACTER / NICKNAME` cast roll, live animated Pac-Man & Ghost chase strip, point legend, and `1 PLAYER START` prompt.
- **Authentic 28×31 Maze** — 240 pellets + 4 power pellets (`244` total dots), seamless rounded cobalt-blue walls, pink ghost-house gate, and side wraparound tunnels.
- **Smooth Tile-Center Controls** — Fixed-timestep 60 Hz physics with buffered 90° cornering, instant 180° corridor reversals, and clean wall clamping.
- **The Original Four Ghosts** — Each ghost uses its classic arcade targeting and Scatter/Chase wave schedule:
  - 🔴 **Blinky** *(Shadow)* — Relentlessly targets Pac-Man's current tile and speeds up in Cruise Elroy mode as dots run low.
  - 🌸 **Pinky** *(Speedy)* — Ambushes 4 tiles ahead of Pac-Man's facing direction.
  - 🩵 **Inky** *(Bashful)* — Flanks using a doubled vector from Blinky through 2 tiles ahead of Pac-Man.
  - 🟠 **Clyde** *(Pokey)* — Chases when far away, retreats to his bottom-left corner when within 8 tiles.
- **Retro Arcade Polish** — Bonus fruit appearances (at 70 and 170 dots eaten), floating score popups, level-clear maze flashing, Pac-Man peel-away death animation, `localStorage` high score, custom Pac-Man SVG icon, and synthesized Web Audio SFX.

---

## 🎮 Controls

| Action | Keyboard | Touch |
| :--- | :--- | :--- |
| **Start Game** | `Space` or `Enter` | `1 PLAYER START` button |
| **Move** | `↑` `↓` `←` `→` or `W` `A` `S` `D` | Swipe maze or on-screen D-pad |
| **Pause / Resume** | `Space` or `P` | `RESUME` button |
| **Restart** | `R` (or `Enter` on Game Over) | `RESTART` / `PLAY AGAIN` button |
| **Title Screen** | `Esc` | `TITLE` button |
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
public/
├── index.html                 # App shell & Pac-Man SVG favicon link
└── pacman.svg                 # Custom Pac-Man arcade icon

src/
├── components/
│   ├── GameRenderer.tsx       # High-DPI Canvas maze, Pac-Man, ghosts, and fruit sprites
│   ├── GameUI.tsx             # 1UP / High Score header, lives & fruit bar, touch D-pad
│   └── StartScreen.tsx        # Classic attract screen with cast roll & chase animation
├── config/
│   └── gameConfig.ts          # 28x31 maze layout, speeds, fruit table, Scatter/Chase waves
├── engine/
│   ├── GameEngine.ts          # Fixed-timestep simulation, ghost AI, and collision logic
│   ├── GameEngine.test.ts     # Unit tests for movement, ghost house, scoring, and levels
│   └── SoundEngine.ts         # Web Audio API retro arcade sound synthesizer
├── types/
│   └── game.ts                # Core entities, states, and maze cell types
├── App.tsx                    # 60Hz loop, title/game routing, keyboard & swipe input
├── App.css                    # Classic arcade cabinet layout and responsive styles
└── index.tsx                  # React entry point
```

---

```text
          INSERT COIN  ·  READY!  ·  WAKA WAKA WAKA
```
