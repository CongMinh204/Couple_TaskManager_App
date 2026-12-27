"use client";

import { useEffect } from "react";
import { useSession } from "@/hooks/use-account";
import { useDeviceState } from "@/hooks/use-device";
import { stayOn } from "@/lib/device";

/** Once per visit, a device with reminders says that it is there and whose it is. */
export function DeviceSync() {
  const id = useSession().data?.id;
  // Settings and the forms know it then from their first picture on.
  useDeviceState();
  useEffect(() => {
    // Offline, or refused: the next visit says it again.
    if (id) stayOn().catch(() => undefined);
  }, [id]);
  return null;
}
