"use client";

import { useEffect, useMemo } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChoiceList } from "@/components/ChoiceList";
import { EventLog } from "@/components/EventLog";
import type {
  Choice,
  Condition,
  Effect,
  GameState,
  HistoryEntry,
  Scene,
} from "@/game/engine/types";
import { checkChoiceConditions } from "@/game/engine/evaluator";
import { getItemName } from "@/game/content/items";

interface SceneViewProps {
  scene: Scene;
  state: GameState;
  history: HistoryEntry[];
  onChoice: (choice: Choice) => void;
  disableShortcuts?: boolean;
}

const conditionToMessage = (condition: Condition) => {
  switch (condition.kind) {
    case "hasItem":
      return `Requires ${getItemName(condition.itemId)}`;
    case "statGte":
      return `Requires ${condition.stat.toUpperCase()} ≥ ${condition.value}`;
    case "flagIs":
      return `Requires ${condition.key} = ${String(condition.value)}`;
    default:
      return null;
  }
};

const isGoldEffect = (effect: Effect): effect is Extract<Effect, { kind: "stat" }> =>
  effect.kind === "stat" && effect.stat === "gold";

const formatChoiceLabel = (choice: Choice) => {
  if (!choice.effects) {
    return choice.label;
  }

  const goldEffect = choice.effects.find(isGoldEffect);

  if (!goldEffect || goldEffect.delta === 0) {
    return choice.label;
  }

  const amount = Math.abs(goldEffect.delta);
  const suffix = goldEffect.delta < 0 ? ` (${amount}g)` : ` (+${amount}g)`;
  return `${choice.label}${suffix}`;
};

export function SceneView({
  scene,
  state,
  history,
  onChoice,
  disableShortcuts = false,
}: SceneViewProps) {
  const choiceItems = useMemo(() => {
    return scene.choices.map((choice) => {
      const results = checkChoiceConditions(state, choice);
      const failed = results.filter((result) => !result.passed);
      const reasons = failed
        .map((result) => conditionToMessage(result.condition))
        .filter((value): value is string => Boolean(value));

      return {
        choice,
        displayLabel: formatChoiceLabel(choice),
        disabled: failed.length > 0,
        reason: reasons.join(" • ") || undefined,
      };
    });
  }, [scene.choices, state]);

  useEffect(() => {
    if (disableShortcuts) {
      return;
    }

    const handler = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      const digit = Number.parseInt(event.key, 10);
      if (Number.isNaN(digit) || digit <= 0 || digit > choiceItems.length) {
        return;
      }

      const { choice, disabled } = choiceItems[digit - 1];
      if (disabled) {
        return;
      }

      event.preventDefault();
      onChoice(choice);
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [choiceItems, disableShortcuts, onChoice]);

  const paragraphs = scene.body
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <Card className="bg-background/70">
        <CardHeader className="space-y-2">
          <CardTitle className="text-2xl font-bold text-primary">{scene.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          <ChoiceList items={choiceItems} onSelect={onChoice} />
        </CardContent>
      </Card>
      <EventLog entries={history} className="h-full" />
    </div>
  );
}
