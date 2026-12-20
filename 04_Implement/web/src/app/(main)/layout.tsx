import { AppShell } from "@/components/shell/app-shell";
import { PendingDeletesProvider } from "@/components/tasks/pending-deletes";

export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell>
      <PendingDeletesProvider>{children}</PendingDeletesProvider>
    </AppShell>
  );
}
