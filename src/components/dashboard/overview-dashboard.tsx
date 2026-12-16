import { KolliteChatWorkspace } from "@/components/chat/kollite-chat-workspace";
import type { WorkspaceOverviewData } from "@/types/charja";

export function OverviewDashboard({ data: _data }: { data: WorkspaceOverviewData }) {
  return <KolliteChatWorkspace />;
}
