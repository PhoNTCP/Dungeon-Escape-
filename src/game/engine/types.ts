import type { DifficultyLevel } from "@/game/config/difficulty";

export type Dice = "d6" | "d20" | { faces: number };

export type StatName =
  | "hp"
  | "stamina"
  | "luck"
  | "attack"
  | "defense"
  | "gold"
  | "hunger"
  | "fear"
  | "light";

export interface GameStats {
  hp: number;
  stamina: number;
  luck: number;
  attack: number;
  defense: number;
  gold: number;
  hunger: number;
  fear: number;
  light: number;
}

export type FlagValue = string | number | boolean;

export interface SeedState {
  seed: string;
  counter: number;
}

export type Condition =
  | { kind: "hasItem"; itemId: string }
  | { kind: "statGte"; stat: StatName; value: number }
  | { kind: "flagIs"; key: string; value: FlagValue };

export type Effect =
  | { kind: "stat"; stat: StatName; delta: number }
  | { kind: "addItem"; itemId: string }
  | { kind: "removeItem"; itemId: string }
  | { kind: "equip"; itemId: string }
  | { kind: "unequip"; itemId: string }
  | { kind: "flagSet"; key: string; value: FlagValue }
  | { kind: "flagUnset"; key: string }
  | { kind: "goto"; sceneId: string }
  | { kind: "log"; message: string }
  | { kind: "endGame"; endingId: string };

export interface RandomTableEntry {
  range: [number, number];
  description?: string;
  effects?: Effect[];
}

export interface RandomTable {
  dice: Dice;
  mod?: number;
  label?: string;
  entries: RandomTableEntry[];
}

export interface Choice {
  id: string;
  label: string;
  description?: string;
  conditions?: Condition[];
  effects?: Effect[];
  randomTable?: RandomTable;
}

export interface Scene {
  id: string;
  title: string;
  body: string;
  image?: string;
  choices: Choice[];
  onEnter?: Effect[];
}

interface HistoryBaseEntry {
  id: string;
  timestamp: string;
  message: string;
}

export interface ChoiceHistoryEntry extends HistoryBaseEntry {
  type: "choice";
  sceneId: string;
  choiceId: string;
}

export interface LogHistoryEntry extends HistoryBaseEntry {
  type: "log";
}

export interface ItemHistoryEntry extends HistoryBaseEntry {
  type: "item";
  itemId: string;
  action: "use" | "drop" | "equip" | "unequip";
}

export type HistoryEntry = ChoiceHistoryEntry | LogHistoryEntry | ItemHistoryEntry;

export interface GameState {
  stats: GameStats;
  flags: Record<string, FlagValue>;
  inventory: string[];
  equipped: string[];
  currentScene: string | null;
  history: HistoryEntry[];
  seed: SeedState;
  status: "idle" | "in-progress" | "ended";
  endingId: string | null;
  startedAt: string | null;
  updatedAt: string | null;
  difficulty: DifficultyLevel;
  modifiers: {
    luck: number;
  };
}
