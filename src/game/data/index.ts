import rawScenes from "./scenes.json";
import type { Choice, RandomTable, RandomTableEntry, Scene } from "../engine/types";

const START_SCENE_ID_INTERNAL = "gloom-hall" as const;

const normalizeRandomTable = (table: RandomTable | undefined): RandomTable | undefined => {
  if (!table) {
    return undefined;
  }

  const entries = table.entries.map<RandomTableEntry>((entry) => ({
    range: [entry.range[0], entry.range[1]],
    description: entry.description,
    effects: entry.effects?.map((effect) => ({ ...effect })),
  }));

  return {
    dice: table.dice,
    mod: table.mod,
    label: table.label,
    entries,
  };
};

const normalizeChoice = (choice: Choice): Choice => ({
  id: choice.id,
  label: choice.label,
  description: choice.description,
  conditions: choice.conditions?.map((condition) => ({ ...condition })),
  effects: choice.effects?.map((effect) => ({ ...effect })),
  randomTable: normalizeRandomTable(choice.randomTable),
});

const normalizeScene = (scene: Scene): Scene => ({
  id: scene.id,
  title: scene.title,
  body: scene.body,
  image: scene.image,
  choices: scene.choices.map(normalizeChoice),
  onEnter: scene.onEnter?.map((effect) => ({ ...effect })),
});

const RAW_SCENES = (rawScenes as Scene[]).map(normalizeScene);
const SCENE_MAP: Record<string, Scene> = RAW_SCENES.reduce(
  (acc, scene) => {
    acc[scene.id] = scene;
    return acc;
  },
  {} as Record<string, Scene>,
);

export const START_SCENE_ID = START_SCENE_ID_INTERNAL;

export const listScenes = (): Scene[] => RAW_SCENES.map(normalizeScene);

export const getSceneById = (id: string | null | undefined): Scene | undefined => {
  if (!id) {
    return undefined;
  }

  const scene = SCENE_MAP[id];
  return scene ? normalizeScene(scene) : undefined;
};

export const hasScene = (id: string): boolean => Boolean(SCENE_MAP[id]);
