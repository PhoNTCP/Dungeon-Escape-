import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { evaluateChoice } from "./evaluator";
import type { RollDetailedResult } from "./rng";
import type { Choice, GameState, Scene } from "./types";

const baseState = (): GameState => ({
  stats: {
    hp: 10,
    stamina: 10,
    luck: 5,
    attack: 3,
    defense: 3,
    gold: 0,
    hunger: 0,
    fear: 2,
    light: 1,
  },
  flags: {},
  inventory: ["torch"],
  equipped: [],
  currentScene: "intro",
  history: [],
  seed: { seed: "test-seed", counter: 0 },
  status: "idle",
  endingId: null,
  startedAt: new Date("2025-01-01T00:00:00.000Z").toISOString(),
  updatedAt: new Date("2025-01-01T00:00:00.000Z").toISOString(),
  difficulty: "normal",
  modifiers: { luck: 0 },
});

const baseScene: Scene = {
  id: "intro",
  title: "Intro",
  body: "You stand at the dungeon entrance.",
  choices: [],
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2025-01-01T00:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("evaluateChoice", () => {
  it("applies effects and records history", () => {
    const state = baseState();
    const choice: Choice = {
      id: "open-door",
      label: "Open the door",
      effects: [
        { kind: "stat", stat: "hp", delta: -2 },
        { kind: "addItem", itemId: "rusty-key" },
        { kind: "goto", sceneId: "hall" },
        { kind: "log", message: "The hinges screech loudly." },
      ],
    };

    const result = evaluateChoice(state, baseScene, choice);

    expect(result).not.toBe(state);
    expect(result.stats.hp).toBe(8);
    expect(result.inventory).toContain("rusty-key");
    expect(result.currentScene).toBe("hall");
    expect(result.status).toBe("in-progress");

    expect(result.history).toHaveLength(2);
    expect(result.history[0]).toMatchObject({
      type: "choice",
      choiceId: "open-door",
    });
    expect(result.history[1]).toMatchObject({
      type: "log",
      message: "The hinges screech loudly.",
    });
  });

  it("prevents execution when conditions fail", () => {
    const state = baseState();
    const choice: Choice = {
      id: "locked-chest",
      label: "Open the locked chest",
      conditions: [{ kind: "hasItem", itemId: "silver-key" }],
      effects: [{ kind: "stat", stat: "gold", delta: 50 }],
    };

    const result = evaluateChoice(state, baseScene, choice);

    expect(result).toBe(state);
    expect(state.history).toHaveLength(0);
    expect(state.stats.gold).toBe(0);
  });

  it("supports flag mutations and ending the game", () => {
    const state = baseState();
    const choice: Choice = {
      id: "escape",
      label: "Escape the dungeon",
      effects: [
        { kind: "flagSet", key: "escaped", value: true },
        { kind: "endGame", endingId: "escape-good" },
      ],
    };

    const result = evaluateChoice(state, baseScene, choice);

    expect(result.flags.escaped).toBe(true);
    expect(result.status).toBe("ended");
    expect(result.endingId).toBe("escape-good");
    expect(result.currentScene).toBeNull();
  });

  it("throws if a random table choice is resolved without context", () => {
    const state = baseState();
    const choice: Choice = {
      id: "gamble",
      label: "Play a risky game",
      randomTable: {
        dice: "d6",
        entries: [
          {
            range: [1, 6],
            description: "Anything could happen.",
          },
        ],
      },
    };

    expect(() => evaluateChoice(state, baseScene, choice)).toThrow(/requires a random outcome/i);
  });

  it("applies random table outcomes and logs the roll details", () => {
    const state = baseState();
    const choice: Choice = {
      id: "call-fate",
      label: "Call on fate",
      randomTable: {
        dice: "d20",
        mod: 2,
        label: "Fate roll",
        entries: [
          {
            range: [1, 10],
            description: "Fate rejects you.",
            effects: [{ kind: "stat", stat: "hp", delta: -2 }],
          },
          {
            range: [11, 20],
            description: "Fortune smiles.",
            effects: [{ kind: "stat", stat: "gold", delta: 15 }],
          },
        ],
      },
    };

    const randomTable = choice.randomTable!;
    const detail: RollDetailedResult = {
      faces: 20,
      raw: 15,
      modifier: 2,
      total: 17,
      nextSeed: { seed: "test-seed", counter: 1 },
      breakdown: [{ label: "Table", value: 2 }],
      log: undefined,
    };

    const randomContext = {
      detail,
      entry: randomTable.entries[1],
      table: randomTable,
    };

    const result = evaluateChoice(state, baseScene, choice, { random: randomContext });

    expect(result.stats.gold).toBe(15);
    expect(state.stats.gold).toBe(0);
    expect(result.history).toHaveLength(2);
    expect(result.history[1]).toMatchObject({
      type: "log",
      message: "Rolled Fate roll: 15 + Table(2) = 17 - Fortune smiles.",
    });
  });
  it("handles inventory and equipment adjustments", () => {
    const state = baseState();
    state.stats.gold = 20;

    const armChoice: Choice = {
      id: "arm-up",
      label: "Arm yourself with a dagger",
      effects: [
        { kind: "stat", stat: "gold", delta: -12 },
        { kind: "addItem", itemId: "iron-dagger" },
        { kind: "equip", itemId: "iron-dagger" },
      ],
    };

    const armed = evaluateChoice(state, baseScene, armChoice);

    expect(armed.stats.gold).toBe(8);
    expect(armed.inventory).toContain("iron-dagger");
    expect(armed.equipped).toContain("iron-dagger");
    expect(armed.stats.attack).toBe(5);

    const stowChoice: Choice = {
      id: "stow-dagger",
      label: "Stow the dagger",
      effects: [{ kind: "unequip", itemId: "iron-dagger" }],
    };

    const stowed = evaluateChoice(armed, baseScene, stowChoice);

    expect(stowed.equipped).not.toContain("iron-dagger");
    expect(stowed.stats.attack).toBe(3);
  });
});
