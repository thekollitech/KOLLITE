import { notFound } from "next/navigation";
import { AgentsView } from "@/components/modules/agents-view";
import { BrowserView } from "@/components/modules/browser-view";
import { ComputerView } from "@/components/modules/computer-view";
import { ConnectView } from "@/components/modules/connect-view";
import { ControlView } from "@/components/modules/control-view";
import { CreateView } from "@/components/modules/create-view";
import { FlowView } from "@/components/modules/flow-view";
import { KolliteAiView } from "@/components/modules/kollite-ai-view";
import { MemoryView } from "@/components/modules/memory-view";
import { StudioView } from "@/components/modules/studio-view";
import { TeamsView } from "@/components/modules/teams-view";
import { WorkView } from "@/components/modules/work-view";
import { CHARJA_NAV_ITEMS } from "@/config/navigation";

export function generateStaticParams() {
  return CHARJA_NAV_ITEMS.filter((item) => item.id !== "overview").map((item) => ({
    section: item.id
  }));
}

export default async function ModuleSectionPage({
  params
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  switch (section) {
    case "ai":
      return <KolliteAiView />;
    case "agents":
      return <AgentsView />;
    case "memory":
      return <MemoryView />;
    case "work":
      return <WorkView />;
    case "browser":
      return <BrowserView />;
    case "computer":
      return <ComputerView />;
    case "studio":
      return <StudioView />;
    case "flow":
      return <FlowView />;
    case "create":
      return <CreateView />;
    case "connect":
      return <ConnectView />;
    case "teams":
      return <TeamsView />;
    case "control":
      return <ControlView />;
    default:
      notFound();
  }
}
