import type {
  Choice,
  Condition,
  Effect,
  GameState,
  HistoryEntry,
  RandomTable,
  RandomTableEntry,
  Scene,
  StatName,
} from "./types";
import type { RollDetailedResult } from "./rng";
import { equipItem, unequipItem } from "./equipment";

export interface ConditionCheckResult {
  condition: Condition;
  passed: boolean;
}

const createEntryId = (entries: HistoryEntry[]) => `entry-${entries.length + 1}`;

const cloneState = (state: GameState): GameState => ({
  ...state,
  stats: { ...state.stats },
  flags: { ...state.flags },
  inventory: [...state.inventory],
  equipped: [...state.equipped],
  history: [...state.history],
  seed: { ...state.seed },
  modifiers: { ...state.modifiers },
});

const hasItem = (state: GameState, itemId: string) => state.inventory.includes(itemId);

const assertNever = (value: never): never => {
  throw new Error(`Unhandled variant: ${JSON.stringify(value)}`);
};

export const evaluateCondition = (state: GameState, condition: Condition): boolean => {
  switch (condition.kind) {
    case "hasItem":
      return hasItem(state, condition.itemId);
    case "statGte":
      return state.stats[condition.stat] >= condition.value;
    case "flagIs": {
      const current = state.flags[condition.key];
      if (condition.value === false) {
        return (current ?? false) === false;
      }
      return current === condition.value;
    }
    default:
      return assertNever(condition);
  }
};

export const checkChoiceConditions = (state: GameState, choice: Choice): ConditionCheckResult[] =>
  (choice.conditions ?? []).map((condition) => ({
    condition,
    passed: evaluateCondition(state, condition),
  }));

const applyStatDelta = (state: GameState, stat: StatName, delta: number) => {
  state.stats[stat] += delta;
};

const removeFromArray = <T>(items: T[], predicate: (value: T) => boolean) => {
  const next: T[] = [];
  for (const item of items) {
    if (!predicate(item)) {
      next.push(item);
    }
  }

  return next;
};

const applyEquipment = (state: GameState, itemId: string) => {
  const updated = equipItem(state, itemId);
  state.stats = updated.stats;
  state.equipped = updated.equipped;
};

const removeEquipment = (state: GameState, itemId: string) => {
  const updated = unequipItem(state, itemId);
  state.stats = updated.stats;
  state.equipped = updated.equipped;
};

const applyEffect = (state: GameState, effect: Effect) => {
  switch (effect.kind) {
    case "stat":
      applyStatDelta(state, effect.stat, effect.delta);
      break;
    case "addItem":
      if (!state.inventory.includes(effect.itemId)) {
        state.inventory = [...state.inventory, effect.itemId];
      }
      break;
    case "removeItem":
      removeEquipment(state, effect.itemId);
      state.inventory = removeFromArray(state.inventory, (item) => item === effect.itemId);
      break;
    case "equip":
      if (!state.inventory.includes(effect.itemId)) {
        state.inventory = [...state.inventory, effect.itemId];
      }
      applyEquipment(state, effect.itemId);
      break;
    case "unequip":
      removeEquipment(state, effect.itemId);
      break;
    case "flagSet":
      state.flags = { ...state.flags, [effect.key]: effect.value };
      break;
    case "flagUnset": {
      const rest = { ...state.flags };
      delete rest[effect.key];
      state.flags = rest;
      break;
    }
    case "goto":
      state.currentScene = effect.sceneId;
      break;
    case "log": {
      const entryId = createEntryId(state.history);
      state.history = [
        ...state.history,
        {
          id: entryId,
          type: "log",
          message: effect.message,
          timestamp: new Date().toISOString(),
        },
      ];
      break;
    }
    case "endGame":
      state.status = "ended";
      state.endingId = effect.endingId;
      state.currentScene = null;
      break;
    default:
      assertNever(effect);
  }
};

const diceLabelFor = (table: RandomTable, faces: number) =>
  table.label ?? (typeof table.dice === "string" ? table.dice : `d${faces}`);

const buildModifierText = (detail: RollDetailedResult) =>
  detail.breakdown
    .map(({ label, value }) => {
      const operator = value >= 0 ? "+" : "-";
      return `${operator} ${label}(${Math.abs(value)})`;
    })
    .join(" ");

export const resolveRandomTableEntry = (
  table: RandomTable,
  roll: number,
): RandomTableEntry | undefined =>
  table.entries.find(({ range }) => roll >= range[0] && roll <= range[1]);

const buildRandomLogMessage = (
  table: RandomTable,
  context: EvaluateChoiceRandomContext,
): string => {
  const { detail, entry } = context;
  const label = diceLabelFor(table, detail.faces);
  const modifierText = detail.breakdown.length > 0 ? ` ${buildModifierText(detail)}` : "";
  const base = `Rolled ${label}: ${detail.raw}${modifierText} = ${detail.total}`;
  const descriptionPart = entry.description ? ` - ${entry.description}` : "";
  return `${base}${descriptionPart}`;
};

export interface EvaluateChoiceRandomContext {
  detail: RollDetailedResult;
  entry: RandomTableEntry;
  table: RandomTable;
}

export interface EvaluateChoiceOptions {
  random?: EvaluateChoiceRandomContext;
}

export function evaluateChoice(
  state: GameState,
  scene: Scene,
  choice: Choice,
  options?: EvaluateChoiceOptions,
): GameState {
  const conditionResults = checkChoiceConditions(state, choice);
  if (conditionResults.some((result) => !result.passed)) {
    return state;
  }

  if (choice.randomTable && !options?.random) {
    throw new Error(`Choice ${choice.id} requires a random outcome but none was provided.`);
  }

  const next = cloneState(state);
  const timestamp = new Date().toISOString();
  const choiceEntryId = createEntryId(next.history);

  next.history = [
    ...next.history,
    {
      id: choiceEntryId,
      type: "choice",
      sceneId: scene.id,
      choiceId: choice.id,
      message: choice.label,
      timestamp,
    },
  ];

  const combinedEffects: Effect[] = [...(choice.effects ?? [])];

  if (options?.random) {
    combinedEffects.push(...(options.random.entry.effects ?? []));
    combinedEffects.push({
      kind: "log",
      message: buildRandomLogMessage(options.random.table, options.random),
    });
  }

  for (const effect of combinedEffects) {
    applyEffect(next, effect);
  }

  if (next.status === "idle") {
    next.status = "in-progress";
  }

  return next;
}
