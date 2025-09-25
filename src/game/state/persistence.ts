import type { GameState } from "../engine/types";

export const SAVE_SLOT_IDS = ["slot-1", "slot-2", "slot-3"] as const;
export type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];
export const AUTOSAVE_SLOT_ID = "autosave" as const;
export type AnySlotId = SaveSlotId | typeof AUTOSAVE_SLOT_ID;

const STORAGE_KEY_PREFIX = "dungeon-escape-slot:";

export interface SerializedGameState {
  version: 1;
  savedAt: string;
  state: GameState;
}

export interface SlotPreview {
  id: AnySlotId;
  savedAt: string;
  sceneId: string | null;
  status: GameState["status"];
  endingId: string | null;
  playTimeMs: number | null;
}

const getStorage = () => {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage;
};

const storageKeyFor = (slotId: AnySlotId) => `${STORAGE_KEY_PREFIX}${slotId}`;

export const serializeGameState = (
  state: GameState,
  savedAt: string = new Date().toISOString(),
): SerializedGameState => ({
  version: 1,
  savedAt,
  state: JSON.parse(JSON.stringify(state)) as GameState,
});

export const deserializeGameState = (payload: SerializedGameState): GameState => {
  if (payload.version !== 1) {
    throw new Error(`Unsupported save version: ${payload.version}`);
  }

  return JSON.parse(JSON.stringify(payload.state)) as GameState;
};

export const saveSlot = (slotId: AnySlotId, payload: SerializedGameState) => {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  try {
    storage.setItem(storageKeyFor(slotId), JSON.stringify(payload));
  } catch (error) {
    console.error("Failed to save slot", slotId, error);
  }
};

export const loadSlot = (slotId: AnySlotId): SerializedGameState | null => {
  const storage = getStorage();
  if (!storage) {
    return null;
  }

  const raw = storage.getItem(storageKeyFor(slotId));
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as SerializedGameState;
    if (parsed.version !== 1) {
      return null;
    }
    return parsed;
  } catch (error) {
    console.error("Failed to parse save slot", slotId, error);
    return null;
  }
};

export const clearSlot = (slotId: AnySlotId) => {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  storage.removeItem(storageKeyFor(slotId));
};

const toPreview = (slotId: AnySlotId, payload: SerializedGameState): SlotPreview => {
  const { state, savedAt } = payload;
  const playTimeMs = state.startedAt ? Date.parse(savedAt) - Date.parse(state.startedAt) : null;

  return {
    id: slotId,
    savedAt,
    sceneId: state.currentScene,
    status: state.status,
    endingId: state.endingId,
    playTimeMs,
  };
};

export const getSlotPreview = (slotId: AnySlotId): SlotPreview | null => {
  const payload = loadSlot(slotId);
  if (!payload) {
    return null;
  }

  return toPreview(slotId, payload);
};

export const listSlotPreviews = (): SlotPreview[] => {
  if (typeof window === "undefined") {
    return [];
  }

  const ids: AnySlotId[] = [...SAVE_SLOT_IDS, AUTOSAVE_SLOT_ID];
  const previews = ids
    .map((id) => getSlotPreview(id))
    .filter((value): value is SlotPreview => Boolean(value));

  return previews.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
};
