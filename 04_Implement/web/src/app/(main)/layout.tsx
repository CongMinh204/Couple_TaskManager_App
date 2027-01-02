import { SettingsWindow } from "@/components/settings/settings-window";
import { AppShell } from "@/components/shell/app-shell";
import { PendingDeletesProvider } from "@/components/tasks/pending-deletes";
import { TaskPopup } from "@/components/tasks/task-popup";
import { SessionEnd } from "@/components/timer/session-end";
import { Together } from "@/components/timer/together";

/** `modal` holds the form of a task or a habit while it is open over a screen (intercepted routes). */
export default function MainLayout({ children, modal }: LayoutProps<"/">) {
  return (
    <AppShell>
      <PendingDeletesProvider>
        {children}
        {modal}
        <TaskPopup />
        <SettingsWindow />
        <SessionEnd />
        <Together />
      </PendingDeletesProvider>
    </AppShell>
  );
}
