import { describe, expect, it } from "vitest";

import { START_SCENE_ID, getSceneById, hasScene, listScenes } from "./index";

describe("scene data loader", () => {
  it("exposes the starting scene and at least five scenes", () => {
    const scenes = listScenes();
    const ids = scenes.map((scene) => scene.id);

    expect(scenes.length).toBeGreaterThanOrEqual(5);
    expect(ids).toContain(START_SCENE_ID);
  });

  it("returns fresh clones so mutations do not leak", () => {
    const scene = getSceneById(START_SCENE_ID);
    if (!scene) {
      throw new Error("Start scene not found");
    }

    scene.title = "Mutated";

    const fresh = getSceneById(START_SCENE_ID);
    expect(fresh?.title).not.toBe("Mutated");
  });

  it("covers the full d20 range for the Whispering Chamber random table", () => {
    const scene = getSceneById("whispering-chamber");
    if (!scene) {
      throw new Error("Whispering chamber scene missing");
    }

    const answerVoices = scene.choices.find((choice) => choice.id === "answer-voices");
    if (!answerVoices?.randomTable) {
      throw new Error("Answer voices choice missing random table");
    }

    expect(answerVoices.randomTable.dice).toBe("d20");

    const covered = new Set<number>();
    answerVoices.randomTable.entries.forEach((entry) => {
      for (let value = entry.range[0]; value <= entry.range[1]; value += 1) {
        covered.add(value);
      }
    });

    expect(covered.size).toBe(20);
    expect(Math.min(...covered)).toBe(1);
    expect(Math.max(...covered)).toBe(20);
  });

  it("reports scene presence with hasScene", () => {
    expect(hasScene("treasure-sanctum")).toBe(true);
    expect(hasScene("missing")).toBe(false);
  });
});
