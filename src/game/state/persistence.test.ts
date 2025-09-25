import { describe, expect, it } from "vitest";

import type { GameState } from "@/game/engine/types";
import { deserializeGameState, serializeGameState } from "./persistence";

const baseState = (): GameState => ({
  stats: {
    hp: 12,
    stamina: 8,
    luck: 3,
    attack: 5,
    defense: 4,
    gold: 15,
    hunger: 1,
    fear: 4,
    light: 2,
  },
  flags: { rescued: true },
  inventory: ["torch", "rusty-key"],
  equipped: ["torch"],
  currentScene: "crossroads",
  history: [
    {
      id: "entry-1",
      type: "choice",
      sceneId: "entrance",
      choiceId: "enter-crossroads",
      message: "Light the torch and descend",
      timestamp: "2025-01-01T00:00:00.000Z",
    },
  ],
  seed: { seed: "seed-123", counter: 7 },
  status: "in-progress",
  endingId: null,
  startedAt: "2025-01-01T00:00:00.000Z",
  updatedAt: "2025-01-01T00:05:00.000Z",
  difficulty: "normal",
  modifiers: { luck: 1 },
});

describe("persistence serialization", () => {
  it("produces an immutable snapshot", () => {
    const original = baseState();
    const savedAt = "2025-01-01T00:05:00.000Z";
    const serialized = serializeGameState(original, savedAt);

    original.stats.hp = 1;
    original.inventory.push("healing-herb");

    expect(serialized.state.stats.hp).toBe(12);
    expect(serialized.state.inventory).toHaveLength(2);
    expect(serialized.savedAt).toBe(savedAt);
  });

  it("restores the same values on deserialize", () => {
    const original = baseState();
    const payload = serializeGameState(original, "2025-01-01T00:05:00.000Z");
    const restored = deserializeGameState(payload);

    expect(restored).toEqual(original);
    restored.stats.hp = 1;
    expect(payload.state.stats.hp).toBe(12);
  });

  it("throws for unsupported versions", () => {
    expect(() =>
      deserializeGameState({
        version: 2 as 1,
        savedAt: new Date().toISOString(),
        state: baseState(),
      }),
    ).toThrow(/Unsupported save version/);
  });
});
