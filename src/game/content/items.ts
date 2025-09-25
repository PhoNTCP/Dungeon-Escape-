import type { GameStats } from "../engine/types";
import itemsData from "../data/items.json";

export type ItemType = "consumable" | "equipment" | "key";
export type EquipmentSlot = "weapon" | "armor" | "trinket";

export interface ItemDefinition {
  id: string;
  name: string;
  type: ItemType;
  description?: string;
  price: number;
  slot?: EquipmentSlot;
  bonuses?: Partial<GameStats>;
}

const normalizeItem = (item: ItemDefinition): ItemDefinition => ({
  id: item.id,
  name: item.name,
  type: item.type,
  description: item.description,
  price: item.price ?? 0,
  slot: item.slot,
  bonuses: item.bonuses,
});

const RAW_ITEMS = (itemsData as ItemDefinition[]).map(normalizeItem);
const ITEM_DEFINITIONS: Record<string, ItemDefinition> = RAW_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, ItemDefinition>,
);

export const listItems = (): ItemDefinition[] => RAW_ITEMS.map((item) => ({ ...item }));

export const getItemDefinition = (id: string) => ITEM_DEFINITIONS[id];

export const getItemName = (id: string) => getItemDefinition(id)?.name ?? id;

export const getItemPrice = (id: string) => getItemDefinition(id)?.price ?? 0;

export const getEquipmentSlot = (id: string): EquipmentSlot | undefined =>
  getItemDefinition(id)?.slot;

export const getEquipmentBonuses = (id: string): Partial<GameStats> =>
  getItemDefinition(id)?.bonuses ?? {};

export const isConsumable = (id: string) => getItemDefinition(id)?.type === "consumable";

export const isEquipment = (id: string) => getItemDefinition(id)?.type === "equipment";
