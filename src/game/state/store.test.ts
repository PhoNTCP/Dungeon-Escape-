import { beforeEach, describe, expect, it, vi } from "vitest";

import { START_SCENE_ID } from "@/game/data/index";
import { useGameEngineStore } from "./store";

describe("useGameEngineStore new game defaults", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-01-01T00:00:00.000Z"));
    useGameEngineStore.getState().newGame({ startingSceneId: null, seed: "reset-seed" });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("provides a torch and herb at the start of a run", () => {
    useGameEngineStore.getState().newGame({ seed: "test-seed", startingSceneId: START_SCENE_ID });

    const state = useGameEngineStore.getState();

    expect(state.inventory).toEqual(expect.arrayContaining(["torch", "healing-herb"]));
    expect(state.equipped).toContain("torch");
    expect(state.stats.luck).toBeGreaterThanOrEqual(6);
    expect(state.stats.gold).toBeGreaterThanOrEqual(6);
  });
});
