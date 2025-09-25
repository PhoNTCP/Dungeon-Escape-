"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, SaveIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AUTOSAVE_SLOT_ID,
  SAVE_SLOT_IDS,
  clearSlot,
  getSlotPreview,
  listSlotPreviews,
  type AnySlotId,
  type SlotPreview,
} from "@/game/state/persistence";
import { useGameEngineStore } from "@/game/state/store";

const ALL_SLOTS: AnySlotId[] = [...SAVE_SLOT_IDS, AUTOSAVE_SLOT_ID];

const SLOT_LABELS: Record<AnySlotId, string> = {
  [AUTOSAVE_SLOT_ID]: "Autosave",
  "slot-1": "Slot 1",
  "slot-2": "Slot 2",
  "slot-3": "Slot 3",
};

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

export default function LoadPage() {
  const router = useRouter();
  const loadFromSlot = useGameEngineStore((state) => state.loadFromSlot);

  const [previews, setPreviews] = useState<Record<AnySlotId, SlotPreview | null>>({
    "slot-1": null,
    "slot-2": null,
    "slot-3": null,
    autosave: null,
  });
  const [selected, setSelected] = useState<AnySlotId | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [loadingSlot, setLoadingSlot] = useState<AnySlotId | null>(null);

  const refresh = () => {
    const list = listSlotPreviews();
    setPreviews((current) => {
      const next: Record<AnySlotId, SlotPreview | null> = { ...current };
      ALL_SLOTS.forEach((id) => {
        next[id] = null;
      });
      list.forEach((entry) => {
        next[entry.id] = entry;
      });
      return next;
    });
  };

  useEffect(() => {
    refresh();
    const handler = (event: StorageEvent) => {
      if (event.key && event.key.startsWith("dungeon-escape-slot:")) {
        refresh();
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("storage", handler);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", handler);
      }
    };
  }, []);

  const selectedPreview = useMemo(
    () => (selected ? (previews[selected] ?? null) : null),
    [previews, selected],
  );

  const handleLoad = () => {
    if (!selected) {
      setStatusMessage("Select a slot to load.");
      return;
    }
    const payload = selectedPreview ?? getSlotPreview(selected);
    if (!payload) {
      setStatusMessage("That slot is empty.");
      return;
    }

    setLoadingSlot(selected);
    const success = loadFromSlot(selected);
    setLoadingSlot(null);
    if (success) {
      router.push("/game");
    } else {
      setStatusMessage("Failed to load slot. It may be corrupted.");
    }
  };

  const handleDelete = (slotId: AnySlotId) => {
    clearSlot(slotId);
    if (selected === slotId) {
      setSelected(null);
    }
    refresh();
    setStatusMessage(`${SLOT_LABELS[slotId] ?? slotId} cleared.`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-4 text-foreground md:p-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Load Adventure</h1>
            <p className="text-sm text-muted-foreground">
              Choose a save slot to resume your journey or manage manual saves.
            </p>
          </div>
          <Button variant="outline" onClick={() => router.push("/")} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to Menu
          </Button>
        </div>

        <section className="grid gap-4 md:grid-cols-2">
          {ALL_SLOTS.map((slotId) => {
            const preview = previews[slotId];
            const isSelected = selected === slotId;
            return (
              <Card
                key={slotId}
                className={`cursor-pointer border-border/50 bg-background/70 transition ${
                  isSelected ? "border-primary" : "hover:border-primary/40"
                }`}
                onClick={() => setSelected(slotId)}
              >
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-lg">
                    <span>{SLOT_LABELS[slotId] ?? slotId}</span>
                    {preview ? <SaveIcon className="h-4 w-4 text-primary" /> : null}
                  </CardTitle>
                  <CardDescription>
                    {preview ? `Saved ${formatDateTime(preview.savedAt)}` : "Empty slot"}
                  </CardDescription>
                </CardHeader>
                {preview && (
                  <CardContent className="space-y-2 text-sm text-muted-foreground">
                    <p>Scene: {preview.sceneId ?? "Unknown"}</p>
                    <p>Status: {preview.status}</p>
                    <p>Playtime: {formatPlaytime(preview.playTimeMs)}</p>
                    {preview.endingId && <p>Ending: {preview.endingId}</p>}
                    <div className="pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDelete(slotId);
                        }}
                      >
                        Clear Slot
                      </Button>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            onClick={handleLoad}
            disabled={!selectedPreview || loadingSlot !== null}
            className="gap-2"
          >
            {loadingSlot ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}{" "}
            Load
          </Button>
          <div className="text-sm text-muted-foreground">
            {statusMessage ||
              (selectedPreview
                ? `Ready to load ${SLOT_LABELS[selectedPreview.id] ?? selectedPreview.id}.`
                : "Select a slot to review its details.")}
          </div>
        </div>
      </div>
    </div>
  );
}
