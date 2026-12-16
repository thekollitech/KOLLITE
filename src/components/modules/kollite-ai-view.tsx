import { KolliteChatWorkspace } from "@/components/chat/kollite-chat-workspace";

export function KolliteAiView() {
  return (
    <KolliteChatWorkspace
      initialMessages={[
        {
          id: "init-1",
          role: "user",
          content:
            "Compare three workspace platforms using public sources. I need a concise report and a spreadsheet of findings and sources."
        },
        {
          id: "init-2",
          role: "assistant",
          agent: "Research agent",
          content:
            "I’ll collect public sources, compare the same criteria across each platform, and flag anything I can’t verify. The draft outputs will stay in this project for your review.",
          suggestedRoute: { label: "Review execution plan", href: "/work/mr-024" }
        }
      ]}
    />
  );
}
