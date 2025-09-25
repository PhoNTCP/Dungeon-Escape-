"use client";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { Choice } from "@/game/engine/types";

interface ChoiceListItem {
  choice: Choice;
  displayLabel: string;
  disabled: boolean;
  reason?: string;
}

interface ChoiceListProps {
  items: ChoiceListItem[];
  onSelect: (choice: Choice) => void;
}

export function ChoiceList({ items, onSelect }: ChoiceListProps) {
  if (!items.length) {
    return <p className="text-sm text-muted-foreground">There are no choices available.</p>;
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex flex-col gap-3">
        {items.map(({ choice, displayLabel, disabled, reason }, index) => {
          const content = (
            <Button
              key={choice.id}
              variant={disabled ? "outline" : "default"}
              className="justify-start gap-3 text-left"
              disabled={disabled}
              onClick={() => onSelect(choice)}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/20 font-semibold">
                {index + 1}
              </span>
              <span className="flex flex-col">
                <span className="font-semibold text-base text-foreground">{displayLabel}</span>
                {choice.description && (
                  <span className="text-xs text-muted-foreground">{choice.description}</span>
                )}
              </span>
            </Button>
          );

          if (disabled && reason) {
            return (
              <Tooltip key={choice.id}>
                <TooltipTrigger asChild>{content}</TooltipTrigger>
                <TooltipContent side="bottom">{reason}</TooltipContent>
              </Tooltip>
            );
          }

          return content;
        })}
      </div>
    </TooltipProvider>
  );
}
