"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getItemDefinition, getItemName, isConsumable, isEquipment } from "@/game/content/items";

interface InventoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inventory: string[];
  equipped: string[];
  onUse: (itemId: string) => void;
  onDrop: (itemId: string) => void;
  onEquip: (itemId: string) => void;
  onUnequip: (itemId: string) => void;
}

export function InventoryModal({
  open,
  onOpenChange,
  inventory,
  equipped,
  onUse,
  onDrop,
  onEquip,
  onUnequip,
}: InventoryModalProps) {
  const uniqueItems = Array.from(new Set(inventory));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Inventory</DialogTitle>
          <DialogDescription>Manage what you carry into the depths.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {uniqueItems.length === 0 && (
            <p className="text-sm text-muted-foreground">Your pack is empty.</p>
          )}
          {uniqueItems.map((itemId) => {
            const meta = getItemDefinition(itemId);
            const name = getItemName(itemId);
            const equippedCount = equipped.filter((entry) => entry === itemId).length;
            const isCurrentlyEquipped = equipped.includes(itemId);
            const amount = inventory.filter((entry) => entry === itemId).length;
            const consumable = isConsumable(itemId);
            const equipment = isEquipment(itemId);

            return (
              <div
                key={itemId}
                className="flex flex-col gap-2 rounded-lg border border-border/60 bg-background/70 p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground">
                      {name}
                      {amount > 1 && (
                        <span className="text-sm text-muted-foreground"> ×{amount}</span>
                      )}
                    </p>
                    {meta?.description && (
                      <p className="text-xs text-muted-foreground">{meta.description}</p>
                    )}
                    {isCurrentlyEquipped && (
                      <p className="text-xs text-emerald-300">Equipped ({equippedCount})</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {consumable && (
                    <Button size="sm" variant="default" onClick={() => onUse(itemId)}>
                      Use
                    </Button>
                  )}
                  {equipment && !isCurrentlyEquipped && (
                    <Button size="sm" variant="secondary" onClick={() => onEquip(itemId)}>
                      Equip
                    </Button>
                  )}
                  {equipment && isCurrentlyEquipped && (
                    <Button size="sm" variant="secondary" onClick={() => onUnequip(itemId)}>
                      Unequip
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onDrop(itemId)}
                    disabled={isCurrentlyEquipped}
                  >
                    Drop
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
