import { OverviewDashboard } from "@/components/dashboard/overview-dashboard";
import { getWorkspaceOverview } from "@/lib/services/workspace-service";

export default async function OverviewPage() {
  const data = await getWorkspaceOverview();
  return <OverviewDashboard data={data} />;
}
