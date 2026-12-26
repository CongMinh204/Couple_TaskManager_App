import { SearchScreen } from "@/components/tasks/search-screen";
import { PageTitle } from "@/components/ui/page-title";

export default async function SearchPage({ searchParams }: PageProps<"/tasks/search">) {
  const { owner } = await searchParams;
  return (
    <>
      <PageTitle of="search" />
      <SearchScreen ownerId={typeof owner === "string" ? owner : undefined} />
    </>
  );
}
