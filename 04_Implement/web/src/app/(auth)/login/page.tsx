import type { Metadata } from "next";
import { headers } from "next/headers";
import { LandingPage } from "@/components/landing/landing-page";
import { visitorOf } from "@/lib/visitor";

export const metadata: Metadata = { title: "Cúp pồ · Việc của hai đứa, gọn trong một chỗ" };

/** SC-01 Login (UC-01). */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [{ error }, head] = await Promise.all([searchParams, headers()]);
  return <LandingPage failed={error !== undefined} visitor={visitorOf(head.get("user-agent") ?? "")} />;
}
