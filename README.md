# Dungeon Escape

A Next.js 15 text adventure featuring deterministic RNG, inventory management, and survival resources (HP, stamina, hunger, fear, light).

## Prerequisites

- Node.js 18.18 or later (required by Next.js 15)
- npm 9+

Verify your versions with the commands node --version and npm --version.

## Setup

1. Install dependencies with npm install.
2. Start the dev server with npm run dev.
3. Open the app at http://localhost:3000 (Next.js will pick another free port if needed).

The game autosaves as you explore, and the in-game pause menu lets you load slots or return to the main menu.

## Available Scripts

| Command | Purpose |
|---------|---------|
| npm install | Installs dependencies |
| npm run dev | Launches the Next.js dev server with hot reload |
| npm run build | Creates an optimized production build |
| npm run start | Serves the production build locally |
| npm run lint | Runs ESLint with the project rules |
| npm run test | Executes the Vitest suite in CI mode |
| npm run test:watch | Runs Vitest in watch mode |
| npm run format | Checks Prettier formatting |
| npm run format:fix | Fixes formatting issues |

## Project Highlights

- App Router + TypeScript with strict settings
- TailwindCSS, shadcn/ui components, and a dark survival UI
- Zustand-driven engine with deterministic seedrandom rolls
- Autosave plus manual save slots (1-3) stored in localStorage
- Scenes, items, and equipment authored via JSON files for fast iteration

Happy exploring, and guard your torchlight!
