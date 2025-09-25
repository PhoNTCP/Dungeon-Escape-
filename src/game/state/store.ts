"use client";

import { create } from "zustand";

import {
  checkChoiceConditions,
  evaluateChoice,
  resolveRandomTableEntry,
  type EvaluateChoiceRandomContext,
} from "../engine/evaluator";
import type { Choice, Dice, GameState, GameStats, Scene } from "../engine/types";
import { rollDetailed, type RollResult } from "../engine/rng";
import { equipItem as applyEquip, unequipItem as applyUnequip } from "../engine/equipment";
import { DIFFICULTY_MAP, type DifficultyLevel } from "../config/difficulty";
import { useGameStore } from "@/store/game-store";
import {
  AUTOSAVE_SLOT_ID,
  SaveSlotId,
  deserializeGameState,
  saveSlot,
  serializeGameState,
  loadSlot,
} from "./persistence";

const STARTING_INVENTORY = ["torch", "healing-herb"] as const;
const STARTING_EQUIPPED = ["torch"] as const;

const DEFAULT_STATS: GameStats = {
  hp: 10,
  stamina: 10,
  luck: 5,
  attack: 3,
  defense: 3,
  gold: 10,
  hunger: 0,
  fear: 2,
  light: 1,
};

const generateSeed = () => {
  if (typeof crypto !== "undefined" && crypto?.getRandomValues) {
    const buffer = new Uint32Array(2);
    crypto.getRandomValues(buffer);
    return Array.from(buffer, (value) => value.toString(36))
      .join("-")
      .slice(0, 16);
  }

  return Math.random().toString(36).slice(2, 18);
};

const cloneGameState = (snapshot: GameState): GameState => ({
  ...snapshot,
  stats: { ...snapshot.stats },
  flags: { ...snapshot.flags },
  inventory: [...snapshot.inventory],
  equipped: [...snapshot.equipped],
  history: [...snapshot.history],
  seed: { ...snapshot.seed },
  modifiers: { ...snapshot.modifiers },
  endingId: snapshot.endingId ?? null,
});

interface InitialStateOptions {
  statsOverride?: Partial<GameStats>;
  difficulty: DifficultyLevel;
}

const applyDifficultyToStats = (stats: GameStats, difficulty: DifficultyLevel): GameStats => {
  const config = DIFFICULTY_MAP[difficulty] ?? DIFFICULTY_MAP.normal;
  const next: GameStats = { ...stats };
  for (const [key, delta] of Object.entries(config.statAdjustments)) {
    const statKey = key as keyof GameStats;
    next[statKey] = (next[statKey] ?? 0) + (delta ?? 0);
  }
  return next;
};

const createInitialState = (
  seed: string,
  startingScene: string | null,
  timestamp: string,
  { statsOverride, difficulty }: InitialStateOptions,
): GameState => {
  const baseStats = { ...DEFAULT_STATS, ...(statsOverride ?? {}) };
  const adjustedStats = applyDifficultyToStats(baseStats, difficulty);
  const config = DIFFICULTY_MAP[difficulty] ?? DIFFICULTY_MAP.normal;

  const baseState: GameState = {
    stats: adjustedStats,
    flags: {},
    inventory: [...STARTING_INVENTORY],
    equipped: [],
    currentScene: startingScene,
    history: [],
    seed: { seed, counter: 0 },
    status: startingScene ? "in-progress" : "idle",
    endingId: null,
    startedAt: timestamp,
    updatedAt: timestamp,
    difficulty,
    modifiers: {
      luck: config.rollModifiers.luck ?? 0,
    },
  };

  let withEquipment = baseState;
  for (const itemId of STARTING_EQUIPPED) {
    withEquipment = applyEquip(withEquipment, itemId);
  }

  return withEquipment;
};

const createHistoryEntryId = (historyLength: number) => `entry-${historyLength + 1}`;

const buildItemHistory = (
  state: GameState,
  message: string,
  itemId: string,
  action: "use" | "drop" | "equip" | "unequip",
) => ({
  id: createHistoryEntryId(state.history.length),
  type: "item" as const,
  itemId,
  action,
  message,
  timestamp: new Date().toISOString(),
});

const withUpdatedTime = (state: GameState, timestamp: string): GameState => ({
  ...state,
  updatedAt: timestamp,
});

const persistAutosave = (state: GameState) => {
  if (typeof window === "undefined") {
    return;
  }

  const savedAt = state.updatedAt ?? new Date().toISOString();
  const payload = serializeGameState(state, savedAt);
  saveSlot(AUTOSAVE_SLOT_ID, payload);
};

export interface NewGameOptions {
  seed?: string;
  startingSceneId?: string | null;
  stats?: Partial<GameStats>;
  difficulty?: DifficultyLevel;
}

export interface GameEngineStore extends GameState {
  newGame: (options?: NewGameOptions) => void;
  load: (snapshot: GameState) => void;
  applyChoice: (scene: Scene, choice: Choice) => void;
  useItem: (itemId: string) => void;
  dropItem: (itemId: string) => void;
  equipItem: (itemId: string) => void;
  unequipItem: (itemId: string) => void;
  roll: (dice: Dice, mod?: number) => RollResult;
  saveToSlot: (slotId: SaveSlotId) => void;
  loadFromSlot: (slotId: SaveSlotId | typeof AUTOSAVE_SLOT_ID) => boolean;
}

const resolveDifficulty = (fallback?: DifficultyLevel): DifficultyLevel => {
  const fromStore = useGameStore.getState().settings.difficulty;
  return fallback ?? fromStore ?? "normal";
};

const normalizeLoadedState = (state: GameState): GameState => {
  const difficulty = state.difficulty ?? resolveDifficulty();
  const config = DIFFICULTY_MAP[difficulty] ?? DIFFICULTY_MAP.normal;
  return {
    ...state,
    difficulty,
    modifiers: {
      luck: state.modifiers?.luck ?? config.rollModifiers.luck ?? 0,
    },
  };
};

export const useGameEngineStore = create<GameEngineStore>((set, get) => ({
  ...createInitialState(generateSeed(), null, new Date().toISOString(), {
    difficulty: resolveDifficulty(),
  }),
  newGame: (options) => {
    const difficulty = resolveDifficulty(options?.difficulty);
    const seed = options?.seed ?? generateSeed();
    const startingScene = options?.startingSceneId ?? null;
    const timestamp = new Date().toISOString();
    const nextState = createInitialState(seed, startingScene, timestamp, {
      statsOverride: options?.stats,
      difficulty,
    });

    set(() => ({ ...nextState }));
    persistAutosave(nextState);
  },
  load: (snapshot) => {
    const normalized = normalizeLoadedState(cloneGameState(snapshot));
    set(() => ({ ...normalized }));
  },
  applyChoice: (scene, choice) => {
    const current = get();

    const conditionResults = checkChoiceConditions(current, choice);
    if (conditionResults.some((result) => !result.passed)) {
      return;
    }

    let baseState: GameState = current;
    let randomContext: EvaluateChoiceRandomContext | undefined;

    if (choice.randomTable) {
      const detail = rollDetailed(choice.randomTable.dice, current.seed, {
        base: choice.randomTable.mod ?? 0,
        luck: current.modifiers.luck ?? 0,
      });
      const entry = resolveRandomTableEntry(choice.randomTable, detail.raw);

      if (!entry) {
        throw new Error(
          `No random table entry matched roll ${detail.raw} for choice ${choice.id}.`,
        );
      }

      randomContext = {
        detail,
        entry,
        table: choice.randomTable,
      };

      baseState = { ...current, seed: detail.nextSeed };
    }

    const evaluated = evaluateChoice(
      baseState,
      scene,
      choice,
      randomContext ? { random: randomContext } : undefined,
    );
    const timestamp = new Date().toISOString();
    const nextState = withUpdatedTime(evaluated, timestamp);
    set(() => ({ ...nextState }));
    persistAutosave(nextState);
  },
  useItem: (itemId) => {
    set((state) => {
      if (!state.inventory.includes(itemId)) {
        return {};
      }

      const baseState = state.equipped.includes(itemId) ? applyUnequip(state, itemId) : state;
      const historyEntry = buildItemHistory(baseState, `Used ${itemId}`, itemId, "use");
      const timestamp = new Date().toISOString();

      const nextState: GameState = {
        ...baseState,
        inventory: baseState.inventory.filter((item) => item !== itemId),
        history: [...baseState.history, historyEntry],
        updatedAt: timestamp,
      };

      persistAutosave(nextState);
      return nextState;
    });
  },
  dropItem: (itemId) => {
    set((state) => {
      if (!state.inventory.includes(itemId)) {
        return {};
      }

      const baseState = state.equipped.includes(itemId) ? applyUnequip(state, itemId) : state;
      const historyEntry = buildItemHistory(baseState, `Dropped ${itemId}`, itemId, "drop");
      const timestamp = new Date().toISOString();

      const nextState: GameState = {
        ...baseState,
        inventory: baseState.inventory.filter((item) => item !== itemId),
        history: [...baseState.history, historyEntry],
        updatedAt: timestamp,
      };

      persistAutosave(nextState);
      return nextState;
    });
  },
  equipItem: (itemId) => {
    set((state) => {
      if (!state.inventory.includes(itemId)) {
        return {};
      }

      const equippedState = applyEquip(state, itemId);
      if (equippedState === state) {
        return {};
      }

      const historyEntry = buildItemHistory(equippedState, `Equipped ${itemId}`, itemId, "equip");
      const timestamp = new Date().toISOString();

      const nextState: GameState = {
        ...equippedState,
        history: [...equippedState.history, historyEntry],
        updatedAt: timestamp,
      };

      persistAutosave(nextState);
      return nextState;
    });
  },
  unequipItem: (itemId) => {
    set((state) => {
      if (!state.equipped.includes(itemId)) {
        return {};
      }

      const unequippedState = applyUnequip(state, itemId);
      if (unequippedState === state) {
        return {};
      }

      const historyEntry = buildItemHistory(
        unequippedState,
        `Unequipped ${itemId}`,
        itemId,
        "unequip",
      );
      const timestamp = new Date().toISOString();

      const nextState: GameState = {
        ...unequippedState,
        history: [...unequippedState.history, historyEntry],
        updatedAt: timestamp,
      };

      persistAutosave(nextState);
      return nextState;
    });
  },
  roll: (dice, mod = 0) => {
    let result: RollResult | null = null;
    set((state) => {
      const detailed = rollDetailed(dice, state.seed, { base: mod });
      result = {
        faces: detailed.faces,
        roll: detailed.raw,
        mod: Math.trunc(mod),
        total: detailed.total,
        nextSeed: detailed.nextSeed,
      };
      return {
        seed: detailed.nextSeed,
        updatedAt: new Date().toISOString(),
      } as Partial<GameState>;
    });

    if (!result) {
      throw new Error("Roll result was not produced.");
    }

    const current = get();
    persistAutosave(current);

    return result;
  },
  saveToSlot: (slotId) => {
    if (typeof window === "undefined") {
      return;
    }

    const timestamp = new Date().toISOString();
    const current = get();
    const snapshot: GameState = { ...current, updatedAt: timestamp };
    const payload = serializeGameState(snapshot, timestamp);
    saveSlot(slotId, payload);
    set(() => ({ updatedAt: timestamp }) as Partial<GameState>);
  },
  loadFromSlot: (slotId) => {
    if (typeof window === "undefined") {
      return false;
    }

    const saved = loadSlot(slotId);
    if (!saved) {
      return false;
    }

    const state = normalizeLoadedState(deserializeGameState(saved));
    const timestamp = new Date().toISOString();
    const hydrated: GameState = { ...state, updatedAt: timestamp };
    set(() => ({ ...hydrated }));
    persistAutosave(hydrated);
    return true;
  },
}));
