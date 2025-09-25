"use client";

import type { JSX } from "react";

import {
  BatteryFull,
  Clover,
  Coins,
  Flashlight,
  Heart,
  Skull,
  UtensilsCrossed,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { GameStats } from "@/game/engine/types";
import { cn } from "@/lib/utils";

interface StatDescriptor {
  key: keyof GameStats;
  label: string;
  icon: JSX.Element;
  highlight?: boolean;
}

interface StatsBarProps {
  stats: GameStats;
  className?: string;
}

const STAT_CONFIG: StatDescriptor[] = [
  { key: "hp", label: "HP", icon: <Heart className="h-4 w-4 text-red-400" />, highlight: true },
  {
    key: "stamina",
    label: "สภาพร่างกาย",
    icon: <BatteryFull className="h-4 w-4 text-amber-300" />,
  },
  {
    key: "hunger",
    label: "ความหิว",
    icon: <UtensilsCrossed className="h-4 w-4 text-orange-400" />,
  },
  {
    key: "fear",
    label: "ความหวาดกลัว",
    icon: <Skull className="h-4 w-4 text-purple-300" />,
  },
  {
    key: "light",
    label: "แสงสว่าง",
    icon: <Flashlight className="h-4 w-4 text-sky-300" />,
  },
  { key: "luck", label: "Luck", icon: <Clover className="h-4 w-4 text-emerald-300" /> },
  { key: "gold", label: "Gold", icon: <Coins className="h-4 w-4 text-yellow-300" /> },
];

export function StatsBar({ stats, className }: StatsBarProps) {
  return (
    <Card className={cn("flex flex-wrap items-center gap-4 bg-background/80 p-4", className)}>
      {STAT_CONFIG.map(({ key, label, icon, highlight }) => (
        <div
          key={key}
          className="flex items-center gap-2 text-sm"
          aria-label={`${label}: ${stats[key]}`}
        >
          <Badge
            variant={highlight ? "default" : "secondary"}
            className="flex items-center gap-1 bg-background/60 text-foreground"
          >
            {icon}
            <span className="font-semibold uppercase tracking-wide text-xs">{label}</span>
          </Badge>
          <span className="text-base font-medium">{stats[key]}</span>
        </div>
      ))}
    </Card>
  );
}
