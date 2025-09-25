import { beforeEach, describe, expect, it } from "vitest";

import { useGameStore } from "./game-store";

const resetStore = () => {
  useGameStore.setState({
    seed: null,
    inventory: [],
    startedAt: null,
    newGameCount: 0,
    settings: {
      difficulty: "normal",
      soundEnabled: true,
    },
  });
};

describe("useGameStore", () => {
  beforeEach(() => {
    resetStore();
  });

  it("creates a new adventure with a seeded inventory", () => {
    const { startNewGame } = useGameStore.getState();

    startNewGame({ seed: "spec-seed" });
    const state = useGameStore.getState();

    expect(state.seed).toBe("spec-seed:normal");
    expect(state.inventory.length).toBeGreaterThan(0);
    expect(state.newGameCount).toBe(1);
  });

  it("switches difficulty settings", () => {
    const { setDifficulty } = useGameStore.getState();

    setDifficulty("hard");

    expect(useGameStore.getState().settings.difficulty).toBe("hard");
  });

  it("toggles sound preferences", () => {
    const { toggleSound } = useGameStore.getState();
    const initial = useGameStore.getState().settings.soundEnabled;

    toggleSound();

    expect(useGameStore.getState().settings.soundEnabled).toBe(!initial);
  });
});
