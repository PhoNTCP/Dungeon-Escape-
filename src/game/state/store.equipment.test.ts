import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useGameEngineStore } from "./store";
import type { GameState } from "../engine/types";

const baseState = (): Partial<GameState> => ({
  stats: {
    hp: 10,
    stamina: 10,
    luck: 5,
    attack: 3,
    defense: 3,
    gold: 20,
    hunger: 0,
    fear: 2,
    light: 1,
  },
  flags: {},
  inventory: ["iron-dagger"],
  equipped: [],
  currentScene: "intro",
  history: [],
  seed: { seed: "spec-seed", counter: 0 },
  status: "in-progress",
  endingId: null,
  startedAt: new Date("2025-01-01T00:00:00.000Z").toISOString(),
  updatedAt: new Date("2025-01-01T00:00:00.000Z").toISOString(),
  difficulty: "normal",
  modifiers: { luck: 0 },
});

describe("useGameEngineStore equipment", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-01-01T00:00:00.000Z"));
    if (typeof window !== "undefined") {
      window.localStorage.clear();
    }
    useGameEngineStore.setState((state) => ({
      ...state,
      ...baseState(),
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
    if (typeof window !== "undefined") {
      window.localStorage.clear();
    }
    useGameEngineStore.setState((state) => ({
      ...state,
      ...baseState(),
    }));
  });

  it("applies stat bonuses when equipping items", () => {
    const { equipItem } = useGameEngineStore.getState();

    equipItem("iron-dagger");

    const next = useGameEngineStore.getState();
    expect(next.equipped).toContain("iron-dagger");
    expect(next.stats.attack).toBe(5);
    expect(next.history[next.history.length - 1]).toMatchObject({
      action: "equip",
      itemId: "iron-dagger",
    });
  });

  it("removes bonuses when dropping equipped items", () => {
    const { equipItem, dropItem } = useGameEngineStore.getState();

    equipItem("iron-dagger");
    dropItem("iron-dagger");

    const next = useGameEngineStore.getState();
    expect(next.inventory).not.toContain("iron-dagger");
    expect(next.equipped).not.toContain("iron-dagger");
    expect(next.stats.attack).toBe(3);
  });
});
