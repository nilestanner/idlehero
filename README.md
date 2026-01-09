# Idle Hero Exploration

A top-down isometric idle game where an AI-controlled hero explores, fights, and collects loot based on their unique personality traits.

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm

### Installation
1. Clone or download this repository.
2. Navigate to the project folder in your terminal.
3. Install dependencies:
   ```bash
   npm install
   ```

### Running the Game
To start the local development server:
```bash
npm run dev
```
Then open the URL shown in your terminal (usually `http://localhost:5173`) in your browser.

## 🧠 Core Systems

### Decision Engine (`src/game/systems/DecisionEngine.ts`)
The "Brain" of the hero. It evaluates all visible objects (Enemies, Chests, Trees) and scores possible actions based on:
- **Traits**: `Brave` heroes prefer fighting, `Curious` heroes prefer exploring.
- **State**: Low Health increases fear, Hunger increases desire to camp.

### Attributes (`src/game/systems/AttributeSystem.ts`)
Defines the personality mix of the hero (e.g., `Brave: 0.8`, `Greedy: 0.2`).

### Memory (`src/game/systems/HeroMemory.ts`)
Allows the hero to remember location of things they ignored previously (e.g., "I saw a chest back there, I should go back now that I'm safe").

## 🛠 Tech Stack
- **Phaser 3**: Rendering and Input.
- **TypeScript**: Logic and Type Safety.
- **Vite**: Build tool and Dev Server.
