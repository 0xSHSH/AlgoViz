"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Player, type PlayerSnapshot } from "@/lib/engine/player";
import type { SortEvent } from "@/lib/engine/types";

/** Creates a Player (pre-loaded so server rendering shows the initial array) and subscribes to it. */
export function usePlayer(initial: readonly number[], events: readonly SortEvent[]): readonly [Player, PlayerSnapshot] {
  const [player] = useState(() => {
    const p = new Player();
    p.load(initial, events);
    return p;
  });
  const snapshot = useSyncExternalStore(player.subscribe, player.getSnapshot, player.getSnapshot);
  useEffect(() => () => player.dispose(), [player]);
  return [player, snapshot] as const;
}
