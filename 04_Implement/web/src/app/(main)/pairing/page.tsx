import type { Metadata } from "next";
import { PairingScreen } from "@/components/pairing/pairing-screen";

export const metadata: Metadata = { title: "Ghép cặp · Cúp pồ" };

/** SC-16 Pairing (UC-39, UC-40, UC-41). */
export default function PairingPage() {
  return <PairingScreen />;
}
