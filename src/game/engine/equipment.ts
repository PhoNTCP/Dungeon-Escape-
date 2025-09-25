import type { GameState, GameStats } from "./types";
import type { EquipmentSlot } from "@/game/content/items";
import { getEquipmentBonuses, getEquipmentSlot, isEquipment } from "@/game/content/items";

const EQUIPMENT_SLOT_LIMITS: Partial<Record<EquipmentSlot, number>> = {
  weapon: 1,
  armor: 1,
};

const applyBonuses = (
  stats: GameStats,
  bonuses: Partial<GameStats>,
  direction: 1 | -1,
): GameStats => {
  if (!bonuses) {
    return stats;
  }

  const next: GameStats = { ...stats };
  for (const [key, rawValue] of Object.entries(bonuses)) {
    const statKey = key as keyof GameStats;
    const value = Number(rawValue);
    if (!Number.isFinite(value) || value === 0) {
      continue;
    }
    next[statKey] = (next[statKey] ?? 0) + direction * value;
  }
  return next;
};

export const unequipItem = (state: GameState, itemId: string): GameState => {
  if (!state.equipped.includes(itemId)) {
    return state;
  }

  const bonuses = getEquipmentBonuses(itemId);
  const stats = applyBonuses(state.stats, bonuses, -1);
  const equipped = state.equipped.filter((id) => id !== itemId);

  return {
    ...state,
    stats,
    equipped,
  };
};

export const equipItem = (state: GameState, itemId: string): GameState => {
  if (!isEquipment(itemId)) {
    return state;
  }

  const slot = getEquipmentSlot(itemId);
  if (!slot) {
    return state;
  }

  let next = state;
  const limit = EQUIPMENT_SLOT_LIMITS[slot];
  if (limit && limit > 0) {
    const equippedInSlot = next.equipped.filter(
      (id) => getEquipmentSlot(id) === slot && id !== itemId,
    );
    if (equippedInSlot.length >= limit) {
      const toRemove = equippedInSlot.slice(0, equippedInSlot.length - limit + 1);
      for (const equippedId of toRemove) {
        next = unequipItem(next, equippedId);
      }
    }
  }

  if (next.equipped.includes(itemId)) {
    return next;
  }

  const bonuses = getEquipmentBonuses(itemId);
  const stats = applyBonuses(next.stats, bonuses, 1);

  return {
    ...next,
    stats,
    equipped: [...next.equipped, itemId],
  };
};
