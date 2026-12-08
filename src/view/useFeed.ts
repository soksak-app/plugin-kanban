// The projection of the service → React state. A page holds no board: it draws the value of the status that it watches and draws it
// again at each change (docs/spec/pages.md#projections).
import { useEffect, useState } from "react";
import type { BoardClient } from "@/host/client";
import type { FeedName, FeedValues } from "@/host/feeds";

/** The value of the projection name, or null until the service gives it. */
export function useFeed<N extends FeedName>(client: BoardClient, name: N): FeedValues[N] | null {
  const [value, setValue] = useState<FeedValues[N] | null>(null);
  useEffect(() => client.watch(name, (v) => setValue(() => v)), [client, name]);
  return value;
}
