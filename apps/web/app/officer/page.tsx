import { ComplaintTable } from "@/components/complaints/complaint-table";
import { AppShell } from "@/components/layout/app-shell";

export default function OfficerPage() {
  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-normal">Officer queue</h1>
        <p className="mt-1 text-sm text-muted-foreground">Update assigned civic issues with progress remarks and resolution status.</p>
      </div>
      <ComplaintTable mode="officer" />
    </AppShell>
  );
}
