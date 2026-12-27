"use client";

import { useEffect, useRef } from "react";
import { getModelContext, registerWebMcpTools } from "@/lib/webmcp";
import {
  createShoppingTools,
  type ShoppingWebMcpBridge,
} from "./shopping-webmcp";

/**
 * Registers the shopping list's WebMCP tools once on mount and keeps them
 * backed by the latest React state/handlers via a ref so tools do not churn
 * on every list update.
 */
export function useShoppingWebMcp(bridge: ShoppingWebMcpBridge): void {
  const bridgeRef = useRef(bridge);

  useEffect(() => {
    bridgeRef.current = bridge;
  });

  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext) {
      return;
    }

    const tools = createShoppingTools({
      getItems: () => bridgeRef.current.getItems(),
      addItem: (name) => bridgeRef.current.addItem(name),
      setItemChecked: (id, checked) =>
        bridgeRef.current.setItemChecked(id, checked),
      setItemRecurring: (id, recurring) =>
        bridgeRef.current.setItemRecurring(id, recurring),
      renameItem: (id, name) => bridgeRef.current.renameItem(id, name),
      deleteItem: (id) => bridgeRef.current.deleteItem(id),
      restoreRecurring: () => bridgeRef.current.restoreRecurring(),
    });

    return registerWebMcpTools(modelContext, tools);
  }, []);
}
