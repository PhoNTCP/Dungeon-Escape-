import seedrandom from "seedrandom";

import type { Dice, SeedState } from "./types";

export interface RollResult {
  faces: number;
  roll: number;
  mod: number;
  total: number;
  nextSeed: SeedState;
}

export interface RollBreakdownEntry {
  label: string;
  value: number;
}

export interface RollDetailedResult {
  faces: number;
  raw: number;
  modifier: number;
  total: number;
  nextSeed: SeedState;
  breakdown: RollBreakdownEntry[];
  log?: string;
}

export interface RollDetailedModifiers {
  base?: number;
  luck?: number;
}

const DICE_FACE_MAP: Record<Exclude<Dice, { faces: number }>, number> = {
  d6: 6,
  d20: 20,
};

const resolveFaces = (dice: Dice): number => {
  if (typeof dice === "string") {
    return DICE_FACE_MAP[dice];
  }

  return dice.faces;
};

const diceLabelFor = (dice: Dice, faces: number) => (typeof dice === "string" ? dice : `d${faces}`);

const normalizeBreakdown = (modifiers: RollDetailedModifiers | undefined): RollBreakdownEntry[] => {
  if (!modifiers) {
    return [];
  }

  const entries: RollBreakdownEntry[] = [];
  if (modifiers.base && modifiers.base !== 0) {
    entries.push({ label: "Table", value: Math.trunc(modifiers.base) });
  }
  if (modifiers.luck && modifiers.luck !== 0) {
    entries.push({ label: "Luck", value: Math.trunc(modifiers.luck) });
  }
  return entries;
};

const composeLogMessage = (
  dice: Dice,
  faces: number,
  raw: number,
  breakdown: RollBreakdownEntry[],
  total: number,
) => {
  if (breakdown.length === 0) {
    return `Rolled ${diceLabelFor(dice, faces)}: ${raw} = ${total}`;
  }

  const modifierText = breakdown
    .map(({ label, value }) => {
      const operator = value >= 0 ? "+" : "-";
      return `${operator} ${label}(${Math.abs(value)})`;
    })
    .join(" ");

  return `Rolled ${diceLabelFor(dice, faces)}: ${raw} ${modifierText} = ${total}`;
};

export function rollDetailed(
  dice: Dice,
  seedState: SeedState,
  modifiers: RollDetailedModifiers = {},
  recordToLog = false,
): RollDetailedResult {
  if (!seedState?.seed) {
    throw new Error("Seed state is required for deterministic rolls.");
  }

  const faces = resolveFaces(dice);
  if (!Number.isInteger(faces) || faces <= 0) {
    throw new Error(`Invalid dice faces value: ${faces}`);
  }

  const rng = seedrandom(`${seedState.seed}:${seedState.counter}`);
  const raw = Math.floor(rng() * faces) + 1;
  const breakdown = normalizeBreakdown(modifiers);
  const modifier = breakdown.reduce((total, entry) => total + entry.value, 0);
  const total = raw + modifier;
  const nextSeed: SeedState = { seed: seedState.seed, counter: seedState.counter + 1 };

  return {
    faces,
    raw,
    modifier,
    total,
    nextSeed,
    breakdown,
    log: recordToLog ? composeLogMessage(dice, faces, raw, breakdown, total) : undefined,
  };
}

export function roll(dice: Dice, mod = 0, seedState: SeedState): RollResult {
  const detailed = rollDetailed(dice, seedState, { base: mod });

  return {
    faces: detailed.faces,
    roll: detailed.raw,
    mod: Math.trunc(mod),
    total: detailed.total,
    nextSeed: detailed.nextSeed,
  };
}
