"use client";

import Link from "next/link";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DIFFICULTIES } from "@/game/config/difficulty";
import { useGameEngineStore } from "@/game/state/store";
import { useGameStore } from "@/store/game-store";
import { useShallow } from "zustand/shallow";

const FORMATTER = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export default function SettingsPage() {
  const { difficulty, setDifficulty, clearProgress, lastRun } = useGameStore(
    useShallow((state) => ({
      difficulty: state.settings.difficulty,
      setDifficulty: state.setDifficulty,
      clearProgress: state.clearProgress,
      lastRun: state.startedAt,
    })),
  );

  const newGame = useGameEngineStore((state) => state.newGame);

  const handleDifficultyChange = (level: typeof difficulty) => {
    setDifficulty(level);
  };

  const handleResetProgress = () => {
    clearProgress();
    newGame({ startingSceneId: null, difficulty });
  };

  const formattedLastRun = useMemo(() => {
    if (!lastRun) {
      return "No completed runs yet.";
    }
    try {
      return `Last run started ${FORMATTER.format(new Date(lastRun))}`;
    } catch {
      return "Progress timestamp unavailable.";
    }
  }, [lastRun]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-6 text-foreground md:p-10">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <header className="flex flex-col gap-2">
          <CardTitle className="text-3xl font-bold">Settings</CardTitle>
          <CardDescription className="text-muted-foreground">
            Tune the expedition to match your desired challenge.
          </CardDescription>
        </header>

        <Card className="bg-background/70 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">Difficulty</CardTitle>
            <CardDescription>
              Difficulty adjusts how forgiving the dungeon is, from lucky breaks to ruthless traps.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {DIFFICULTIES.map((option) => {
              const selected = option.id === difficulty;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleDifficultyChange(option.id)}
                  className={`flex w-full flex-col items-start rounded-lg border p-4 text-left transition ${
                    selected
                      ? "border-primary bg-primary/10"
                      : "border-border/60 hover:border-primary/40"
                  }`}
                >
                  <span className="flex items-center gap-2 text-base font-semibold">
                    {option.label}
                    {selected && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-background">
                        Selected
                      </span>
                    )}
                  </span>
                  <span className="mt-1 text-sm text-muted-foreground">{option.description}</span>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card className="bg-background/70 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">Progress</CardTitle>
            <CardDescription>{formattedLastRun}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              className="border-destructive text-destructive hover:bg-destructive/10"
              onClick={handleResetProgress}
            >
              Reset Progress
            </Button>
            <Link href="/" className="ml-auto">
              <Button variant="secondary">Back to Main Menu</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
