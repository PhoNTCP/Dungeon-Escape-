import { describe, expect, it } from "vitest";

import { roll, rollDetailed } from "./rng";
import type { SeedState } from "./types";

describe("roll", () => {
  it("produces deterministic results for identical seeds", () => {
    const seedState: SeedState = { seed: "alpha-seed", counter: 0 };

    const first = roll("d6", 2, seedState);
    const second = roll("d6", 2, seedState);

    expect(second).toStrictEqual(first);
  });

  it("advances the seed counter each roll", () => {
    const seedState: SeedState = { seed: "alpha-seed", counter: 0 };

    const first = roll("d6", 0, seedState);
    expect(first.nextSeed.counter).toBe(1);

    const second = roll("d6", 0, first.nextSeed);
    expect(second.nextSeed.counter).toBe(2);
    expect(second.roll).toBeGreaterThanOrEqual(1);
    expect(second.roll).toBeLessThanOrEqual(6);
  });

  it("supports custom dice faces and modifiers", () => {
    const seedState: SeedState = { seed: "beta-seed", counter: 3 };

    const outcome = roll({ faces: 8 }, -1, seedState);

    expect(outcome.faces).toBe(8);
    expect(outcome.total).toBe(outcome.roll - 1);
  });

  it("throws for invalid dice input", () => {
    const seedState: SeedState = { seed: "gamma-seed", counter: 0 };

    expect(() => roll({ faces: 0 }, 0, seedState)).toThrow(/invalid dice/i);
  });
});

describe("rollDetailed", () => {
  it("adds modifiers to the total transparently", () => {
    const seedState: SeedState = { seed: "delta-seed", counter: 0 };

    const detailed = rollDetailed("d20", seedState, { base: 1, luck: 2 });

    expect(detailed.total).toBe(detailed.raw + 3);
    expect(detailed.modifier).toBe(3);
    expect(detailed.breakdown).toEqual([
      { label: "Table", value: 1 },
      { label: "Luck", value: 2 },
    ]);
  });
});
