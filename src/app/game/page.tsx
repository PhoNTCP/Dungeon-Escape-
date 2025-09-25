"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useShallow } from "zustand/shallow";

import { InventoryModal } from "@/components/InventoryModal";
import { SceneView } from "@/components/SceneView";
import { StatsBar } from "@/components/StatsBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { START_SCENE_ID, getSceneById } from "@/game/content/scenes";
import type { Choice, GameState } from "@/game/engine/types";
import { useGameEngineStore } from "@/game/state/store";

export default function GamePage() {
  const router = useRouter();
  const [inventoryOpen, setInventoryOpen] = useState(false);

  const {
    stats,
    history,
    inventory,
    equipped,
    currentScene,
    status,
    endingId,
    flags,
    seed,
    startedAt,
    updatedAt,
    difficulty,
    modifiers,
    applyChoice,
    newGame,
    useItem,
    dropItem,
    equipItem,
    unequipItem,
  } = useGameEngineStore(
    useShallow((state) => ({
      stats: state.stats,
      history: state.history,
      inventory: state.inventory,
      equipped: state.equipped,
      currentScene: state.currentScene,
      status: state.status,
      endingId: state.endingId,
      flags: state.flags,
      seed: state.seed,
      startedAt: state.startedAt,
      updatedAt: state.updatedAt,
      difficulty: state.difficulty,
      modifiers: state.modifiers,
      applyChoice: state.applyChoice,
      newGame: state.newGame,
      useItem: state.useItem,
      dropItem: state.dropItem,
      equipItem: state.equipItem,
      unequipItem: state.unequipItem,
    })),
  );

  const scene = useMemo(() => getSceneById(currentScene), [currentScene]);

  useEffect(() => {
    if (!currentScene && status !== "ended") {
      newGame({ startingSceneId: START_SCENE_ID });
    }
  }, [currentScene, status, newGame]);

  const handleChoice = (choice: Choice) => {
    if (!scene) return;
    applyChoice(scene, choice);
    if (choice.id === "main-menu") {
      router.push("/");
    }
  };

  const derivedState = useMemo<GameState>(
    () => ({
      stats,
      flags,
      inventory,
      equipped,
      currentScene,
      history,
      seed,
      status,
      endingId,
      startedAt,
      updatedAt,
      difficulty,
      modifiers,
    }),
    [
      stats,
      flags,
      inventory,
      equipped,
      currentScene,
      history,
      seed,
      status,
      endingId,
      startedAt,
      updatedAt,
      difficulty,
      modifiers,
    ],
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-4 text-foreground md:p-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <StatsBar stats={stats} className="w-full md:flex-1" />
          <div className="flex items-center gap-2 self-start md:self-auto">
            {status === "ended" && (
              <Button
                variant="outline"
                onClick={() => newGame({ startingSceneId: START_SCENE_ID })}
              >
                Start New Run
              </Button>
            )}
            <Button variant="secondary" onClick={() => setInventoryOpen(true)}>
              Inventory
            </Button>
          </div>
        </header>

        <main className="flex-1">
          {status === "ended" ? (
            <Card className="bg-background/70">
              <CardHeader>
                <CardTitle className="text-2xl font-bold">Expedition Complete</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <p>
                  Your journey has concluded with the{" "}
                  <span className="font-semibold">{endingId ?? "unknown"}</span> ending.
                </p>
                <p>
                  Start a new run to chase a different destiny, or rest for now and return when you
                  are ready.
                </p>
              </CardContent>
            </Card>
          ) : scene ? (
            <SceneView
              scene={scene}
              state={derivedState}
              history={history}
              onChoice={handleChoice}
              disableShortcuts={inventoryOpen}
            />
          ) : (
            <Card className="bg-background/70">
              <CardContent className="py-12 text-center text-muted-foreground">
                Exploring...
              </CardContent>
            </Card>
          )}
        </main>
      </div>

      <InventoryModal
        open={inventoryOpen}
        onOpenChange={setInventoryOpen}
        inventory={inventory}
        equipped={equipped}
        onUse={useItem}
        onDrop={dropItem}
        onEquip={equipItem}
        onUnequip={unequipItem}
      />
    </div>
  );
}
