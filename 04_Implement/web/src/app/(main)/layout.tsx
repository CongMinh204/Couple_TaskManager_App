import { AppShell } from "@/components/shell/app-shell";
import { PendingDeletesProvider } from "@/components/tasks/pending-deletes";

/** `modal` holds the add/edit task form while it is open over a screen (intercepted routes). */
export default function MainLayout({ children, modal }: LayoutProps<"/">) {
  return (
    <AppShell>
      <PendingDeletesProvider>
        {children}
        {modal}
      </PendingDeletesProvider>
    </AppShell>
  );
}
