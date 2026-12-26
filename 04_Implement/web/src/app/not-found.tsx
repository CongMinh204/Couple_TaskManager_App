import type { Metadata } from "next";
import { ProblemPage } from "@/components/problem/problem-page";

export const metadata: Metadata = { title: "Không có trang này · Cúp pồ" };

/** Every page brings this one with it, so it is no more than a name here. */
export default function NotFound() {
  return <ProblemPage problem="address" />;
}
