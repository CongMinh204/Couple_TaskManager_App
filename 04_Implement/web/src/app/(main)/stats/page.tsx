import { StatsScreen } from "@/components/stats/stats-screen";
import { PageTitle } from "@/components/ui/page-title";

export default function Page() {
  return (
    <>
      <PageTitle of="stats" />
      <StatsScreen />
    </>
  );
}
