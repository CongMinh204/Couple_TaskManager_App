"use client";

import { useSyncExternalStore } from "react";
import { isOffline, watchConnection } from "@/lib/connection";

/** No answer from the server: everything on the screen is from before, and nothing can be changed (UC-38). */
export const useOffline = () => useSyncExternalStore(watchConnection, isOffline, () => false);
