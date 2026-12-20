import type { Metadata } from "next";
import { SearchScreen } from "@/components/tasks/search-screen";

export const metadata: Metadata = { title: "Tìm kiếm · Cúp pồ" };

export default async function SearchPage({ searchParams }: PageProps<"/tasks/search">) {
  const { owner } = await searchParams;
  return <SearchScreen ownerId={typeof owner === "string" ? owner : undefined} />;
}
