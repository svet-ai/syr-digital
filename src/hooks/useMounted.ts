"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** True only in the browser after hydration — used to render charts client-side only. */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
