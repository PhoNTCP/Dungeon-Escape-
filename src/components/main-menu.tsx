"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, PlayIcon, SaveIcon, Settings2, SparklesIcon } from "lucide-react";
import { useShallow } from "zustand/shallow";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  SAVE_SLOT_IDS,
  AUTOSAVE_SLOT_ID,
  listSlotPreviews,
  type SlotPreview,
} from "@/game/state/persistence";
import { START_SCENE_ID } from "@/game/content/scenes";
import { DIFFICULTY_MAP } from "@/game/config/difficulty";
import { useGameEngineStore, type GameEngineStore } from "@/game/state/store";
import { useGameStore } from "@/store/game-store";

const formatDateTime = (iso?: string | null) => {
  if (!iso) return "--";
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return "--";
  }
};

const formatPlaytime = (ms: number | null) => {
  if (!ms || Number.isNaN(ms) || ms <= 0) {
    return "--";
  }

  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  if (minutes === 0) {
    return `${seconds}s`;
  }
  return `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
};

const SLOT_LABELS: Record<typeof AUTOSAVE_SLOT_ID | (typeof SAVE_SLOT_IDS)[number], string> = {
  [AUTOSAVE_SLOT_ID]: "Autosave",
  "slot-1": "Slot 1",
  "slot-2": "Slot 2",
  "slot-3": "Slot 3",
};

export function MainMenu() {
  const router = useRouter();
  const { newGame, loadFromSlot } = useGameEngineStore(
    useShallow((state: GameEngineStore) => ({
      newGame: state.newGame,
      loadFromSlot: state.loadFromSlot,
    })),
  );
  const difficulty = useGameStore((state) => state.settings.difficulty);

  const [statusMessage, setStatusMessage] = useState("");
  const [slots, setSlots] = useState<SlotPreview[]>([]);

  const refreshSlots = useCallback(() => {
    setSlots(listSlotPreviews());
  }, []);

  useEffect(() => {
    refreshSlots();
    const handler = () => refreshSlots();
    if (typeof window !== "undefined") {
      window.addEventListener("storage", handler);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", handler);
      }
    };
  }, [refreshSlots]);

  const latestSave = useMemo(() => slots[0], [slots]);
  const continueDisabled = !latestSave;
  const difficultyLabel = useMemo(
    () => DIFFICULTY_MAP[difficulty]?.label ?? difficulty,
    [difficulty],
  );

  const handleNewGame = () => {
    newGame({ startingSceneId: START_SCENE_ID });
    setStatusMessage("New expedition prepared. Good luck, adventurer!");
    router.push("/game");
  };

  const handleContinue = () => {
    if (!latestSave) {
      setStatusMessage("No save data found. Start a new adventure!");
      return;
    }

    const success = loadFromSlot(latestSave.id);
    if (success) {
      setStatusMessage(`Continuing from ${SLOT_LABELS[latestSave.id]}.`);
      router.push("/game");
    } else {
      setStatusMessage("Unable to load save. It may be corrupted or missing.");
    }
  };

  const handleLoadPage = () => {
    router.push("/load");
  };

  const handleSettings = () => {
    router.push("/settings");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-12">
      <Card className="w-full max-w-2xl backdrop-blur-md">
        <CardHeader className="space-y-4">
          <div className="flex items-center gap-3">
            <SparklesIcon className="h-10 w-10 text-primary" />
            <div>
              <CardTitle className="text-3xl font-bold">Dungeon Escape</CardTitle>
              <CardDescription className="text-base">
                Choose your path, brave the depths, and keep your story alive.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <section className="grid gap-3">
            <Button size="lg" onClick={handleNewGame} className="gap-2">
              <PlayIcon className="h-5 w-5" /> New Game
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="gap-2"
              onClick={handleContinue}
              disabled={continueDisabled}
            >
              <ArrowRight className="h-5 w-5" /> Continue
            </Button>
            <Button variant="outline" size="lg" className="gap-2" onClick={handleLoadPage}>
              <SaveIcon className="h-5 w-5" /> Load Game
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="gap-2 justify-start"
              onClick={handleSettings}
            >
              <Settings2 className="h-5 w-5" /> Settings ({difficultyLabel})
            </Button>
          </section>

          <section className="rounded-lg border border-dashed border-border/60 bg-background/40 p-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-primary">
              <SaveIcon className="h-5 w-5" /> Latest Saves
            </h2>
            {slots.length === 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                No saves yet. Begin a run to unlock autosave and manual slots.
              </p>
            )}
            {slots.length > 0 && (
              <ul className="mt-3 space-y-3 text-sm text-muted-foreground">
                {slots.slice(0, 3).map((slot) => (
                  <li
                    key={slot.id}
                    className="flex flex-col gap-1 rounded-md border border-border/50 bg-background/60 p-3"
                  >
                    <div className="flex items-center justify-between text-foreground">
                      <span className="font-semibold">{SLOT_LABELS[slot.id] ?? slot.id}</span>
                      <span>{formatDateTime(slot.savedAt)}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
                      <span>Scene: {slot.sceneId ?? "—"}</span>
                      <span>Status: {slot.status}</span>
                      <span>Playtime: {formatPlaytime(slot.playTimeMs)}</span>
                      {slot.endingId && <span>Ending: {slot.endingId}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </CardContent>
        <CardTitle className="sr-only">status</CardTitle>
        <CardDescription className="sr-only">status message</CardDescription>
        <div className="border-t border-border/60 bg-background/60 p-6 text-sm text-muted-foreground">
          {statusMessage ||
            "Progress autosaves each time you enter a new scene. Manual saves are available from the load menu."}
        </div>
      </Card>
    </div>
  );
}
