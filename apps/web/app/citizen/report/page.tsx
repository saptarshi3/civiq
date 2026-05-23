import { AppShell } from "@/components/layout/app-shell";
import { ComplaintForm } from "@/components/complaints/complaint-form";

export default function ReportPage() {
  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-normal">Report an issue</h1>
        <p className="mt-1 text-sm text-muted-foreground">Geo-tagged reports are routed to the correct department for review.</p>
      </div>
      <ComplaintForm />
    </AppShell>
  );
}
