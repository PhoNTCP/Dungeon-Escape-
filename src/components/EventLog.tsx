"use client";

import type { JSX } from "react";

import { PackageOpen, ScrollText, Sparkles } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { HistoryEntry } from "@/game/engine/types";
import { cn } from "@/lib/utils";

interface EventLogProps {
  entries: HistoryEntry[];
  className?: string;
  limit?: number;
}

const ICONS: Record<HistoryEntry["type"], JSX.Element> = {
  choice: <Sparkles className="h-4 w-4 text-primary" />,
  log: <ScrollText className="h-4 w-4 text-muted-foreground" />,
  item: <PackageOpen className="h-4 w-4 text-amber-300" />,
};

const formatTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "--:--";
  }
};

export function EventLog({ entries, className, limit = 6 }: EventLogProps) {
  const recent = entries.slice(-limit).reverse();

  return (
    <Card className={cn("bg-background/60", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Recent Events
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {recent.length === 0 && <p className="text-muted-foreground">No events logged yet.</p>}
        {recent.map((entry) => (
          <div key={entry.id} className="flex items-start gap-3">
            <span className="mt-0.5">{ICONS[entry.type]}</span>
            <div className="flex-1 space-y-1">
              <p className="leading-tight text-foreground">{entry.message}</p>
              <p className="text-xs text-muted-foreground">{formatTime(entry.timestamp)}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
