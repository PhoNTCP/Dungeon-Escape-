import type { GameStats } from "@/game/engine/types";

export type DifficultyLevel = "easy" | "normal" | "hard";

export interface DifficultyDefinition {
  id: DifficultyLevel;
  label: string;
  description: string;
  statAdjustments: Partial<GameStats>;
  rollModifiers: { luck?: number };
}

export const DIFFICULTIES: DifficultyDefinition[] = [
  {
    id: "easy",
    label: "Easy",
    description: "A gentler expedition with a stroke of luck on your side.",
    statAdjustments: {},
    rollModifiers: { luck: 1 },
  },
  {
    id: "normal",
    label: "Normal",
    description: "Standard threats and fair fortune.",
    statAdjustments: {},
    rollModifiers: {},
  },
  {
    id: "hard",
    label: "Hard",
    description: "Harsher blows and unforgiving odds.",
    statAdjustments: { hp: -2 },
    rollModifiers: {},
  },
];

export const DIFFICULTY_MAP: Record<DifficultyLevel, DifficultyDefinition> = DIFFICULTIES.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<DifficultyLevel, DifficultyDefinition>,
);
