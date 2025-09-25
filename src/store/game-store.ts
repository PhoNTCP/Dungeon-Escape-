"use client";

import seedrandom from "seedrandom";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { DIFFICULTIES, type DifficultyLevel } from "@/game/config/difficulty";

const STARTER_ITEMS = ["Rusty Key", "Torch", "Tattered Map", "Rope", "Healing Herb", "Lucky Coin"];

const generateSeed = () => {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const buffer = new Uint32Array(2);
    window.crypto.getRandomValues(buffer);
    return Array.from(buffer, (value) => value.toString(36))
      .join("-")
      .slice(0, 16);
  }

  return Math.random().toString(36).slice(2, 18);
};

const buildStarterInventory = (seed: string) => {
  const rng = seedrandom(seed);
  const shuffled = [...STARTER_ITEMS].sort(() => rng() - 0.5);
  return shuffled.slice(0, 3);
};

const isValidDifficulty = (value: DifficultyLevel | string): value is DifficultyLevel =>
  DIFFICULTIES.some((def) => def.id === value);

const normalizeDifficulty = (value?: DifficultyLevel | string): DifficultyLevel => {
  if (value && isValidDifficulty(value)) {
    return value;
  }
  return "normal";
};

interface GameSettings {
  difficulty: DifficultyLevel;
  soundEnabled: boolean;
}

interface GameStore {
  seed: string | null;
  inventory: string[];
  startedAt: string | null;
  newGameCount: number;
  settings: GameSettings;
  startNewGame: (options?: { seed?: string; difficulty?: DifficultyLevel }) => void;
  clearProgress: () => void;
  setDifficulty: (difficulty: DifficultyLevel) => void;
  toggleSound: () => void;
}

type PersistedGameStore = Pick<
  GameStore,
  "seed" | "inventory" | "startedAt" | "newGameCount" | "settings"
>;

const storage =
  typeof window !== "undefined"
    ? createJSONStorage<PersistedGameStore>(() => window.localStorage)
    : undefined;

export const useGameStore = create<GameStore>()(
  persist<GameStore, [], [], PersistedGameStore>(
    (set, get) => ({
      seed: null,
      inventory: [],
      startedAt: null,
      newGameCount: 0,
      settings: {
        difficulty: "normal",
        soundEnabled: true,
      },
      startNewGame: (options) => {
        const currentSeed = options?.seed ?? generateSeed();
        const difficulty = normalizeDifficulty(options?.difficulty ?? get().settings.difficulty);
        const nextInventory = buildStarterInventory(currentSeed);

        set({
          seed: `${currentSeed}:${difficulty}`,
          inventory: nextInventory,
          startedAt: new Date().toISOString(),
          newGameCount: get().newGameCount + 1,
          settings: {
            ...get().settings,
            difficulty,
          },
        });
      },
      clearProgress: () =>
        set({
          seed: null,
          inventory: [],
          startedAt: null,
        }),
      setDifficulty: (difficulty) =>
        set((state) => ({
          settings: {
            ...state.settings,
            difficulty: normalizeDifficulty(difficulty),
          },
        })),
      toggleSound: () =>
        set((state) => ({
          settings: {
            ...state.settings,
            soundEnabled: !state.settings.soundEnabled,
          },
        })),
    }),
    {
      name: "dungeon-escape-store",
      version: 1,
      storage,
      partialize: (state) =>
        ({
          seed: state.seed,
          inventory: state.inventory,
          startedAt: state.startedAt,
          newGameCount: state.newGameCount,
          settings: state.settings,
        }) satisfies PersistedGameStore,
    },
  ),
);

export const selectHasProgress = (state: GameStore) => Boolean(state.seed);
export const selectSummary = (state: GameStore) => ({
  difficulty: state.settings.difficulty,
  inventorySize: state.inventory.length,
  startedAt: state.startedAt,
  newGameCount: state.newGameCount,
  seed: state.seed,
});
