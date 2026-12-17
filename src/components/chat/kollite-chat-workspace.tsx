"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  Copy,
  Mic,
  Paperclip,
  RefreshCw,
  Share2,
  Sparkles,
  X
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  agent?: string;
  suggestedRoute?: { label: string; href: string };
}

const SUGGESTED_PROMPTS = [
  "Compare three workspace platforms",
  "Draft a weekly operations brief",
  "Audit project memory"
];

const MODELS = ["Auto", "Reasoning", "Fast"] as const;
const BEANS = ["No bean", "Research bean", "Analysis bean", "Reporting bean"] as const;

export function KolliteChatWorkspace({
  initialMessages = []
}: {
  initialMessages?: ChatMessage[];
}) {
  const [messages, setMessages] = React.useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = React.useState("");
  const [model, setModel] = React.useState<(typeof MODELS)[number]>("Auto");
  const [agent, setAgent] = React.useState<(typeof BEANS)[number]>("No bean");
  const [modelOpen, setModelOpen] = React.useState(false);
  const [agentOpen, setAgentOpen] = React.useState(false);
  const [attachedFile, setAttachedFile] = React.useState<string | null>(null);
  const [listening, setListening] = React.useState(false);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [sharedId, setSharedId] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const sendPrompt = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isStreaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: attachedFile ? `${text}\n\n[Attached: ${attachedFile}]` : text
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setAttachedFile(null);
    setIsStreaming(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          modelPreference: model,
          agentId:
            agent === "Research bean"
              ? "agent-research"
              : agent === "Analysis bean"
              ? "agent-analysis"
              : agent === "Reporting bean"
              ? "agent-reporting"
              : undefined
        })
      });
      const data = (await res.json()) as {
        reply?: string;
        modelId?: string;
        memoriesUsed?: number;
        createdTaskId?: string;
        error?: string;
      };
      const reply: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        agent: agent !== "No bean" ? agent : "KOLLITE",
        content: data.reply ?? data.error ?? "No response received.",
        suggestedRoute: data.createdTaskId
          ? { label: "View created task", href: `/work/${data.createdTaskId}` }
          : undefined
      };
      setMessages((prev) => [...prev, reply]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          role: "assistant",
          content: "Unable to reach /api/chat. Check server status."
        }
      ]);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleShare = async (id: string, text: string) => {
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: "KOLLITE", text });
      } else {
        await navigator.clipboard?.writeText(text);
      }
      setSharedId(id);
      setTimeout(() => setSharedId(null), 1500);
    } catch {
      // User dismissed native share sheet
    }
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser || isStreaming) return;
    setMessages((prev) => prev.slice(0, -1));
    void sendPrompt(lastUser.content);
  };

  const isEmpty = messages.length === 0;

  const composer = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void sendPrompt(input);
      }}
      className="liquid-glass-composer w-full rounded-[24px] px-4 py-3.5 transition-all focus-within:border-charja-teal/55 focus-within:shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_20px_50px_rgba(13,148,136,0.18)]"
    >
      {attachedFile && (
        <div className="mb-2 inline-flex items-center gap-2 rounded-[10px] border border-charja-white/20 bg-charja-white/10 px-2.5 py-1 text-xs text-charja-white">
          <Paperclip className="h-3 w-3 text-charja-teal" />
          <span>{attachedFile}</span>
          <button
            type="button"
            onClick={() => setAttachedFile(null)}
            aria-label="Remove attachment"
            className="text-charja-white/70 hover:text-charja-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      <textarea
        rows={isEmpty ? 2 : 1}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void sendPrompt(input);
          }
        }}
        placeholder="Ask KOLLITE anything..."
        className="w-full resize-none bg-transparent px-1 py-1 text-[15px] leading-relaxed text-charja-white placeholder:text-charja-white/55 focus:outline-none"
      />

      <div className="mt-2 flex items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Model Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setModelOpen((v) => !v);
                setAgentOpen(false);
              }}
              className="inline-flex items-center gap-1 rounded-[10px] border border-charja-white/15 bg-charja-white/10 px-2.5 py-1 text-xs font-medium text-charja-white transition-colors hover:bg-charja-white/15"
            >
              <Sparkles className="h-3 w-3 text-charja-teal" />
              {model}
              <ChevronDown className="h-3 w-3 text-charja-white/70" />
            </button>
            {modelOpen && (
              <div className="liquid-glass-dark absolute bottom-full left-0 z-30 mb-1.5 w-32 rounded-[12px] p-1">
                {MODELS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setModel(m);
                      setModelOpen(false);
                    }}
                    className="block w-full rounded-[8px] px-2.5 py-1.5 text-left text-xs text-charja-white/90 hover:bg-charja-white/10"
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Bean Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAgentOpen((v) => !v);
                setModelOpen(false);
              }}
              className="inline-flex items-center gap-1 rounded-[10px] border border-charja-white/15 bg-charja-white/10 px-2.5 py-1 text-xs font-medium text-charja-white transition-colors hover:bg-charja-white/15"
            >
              <Bot className="h-3 w-3 text-charja-white/75" />
              {agent}
              <ChevronDown className="h-3 w-3 text-charja-white/70" />
            </button>
            {agentOpen && (
              <div className="liquid-glass-dark absolute bottom-full left-0 z-30 mb-1.5 w-44 rounded-[12px] p-1">
                {BEANS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setAgent(a);
                      setAgentOpen(false);
                    }}
                    className="block w-full rounded-[8px] px-2.5 py-1.5 text-left text-xs text-charja-white/90 hover:bg-charja-white/10"
                  >
                    {a}
                  </button>
                ))}
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setAttachedFile(file.name);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach file"
            className="rounded-[10px] p-1.5 text-charja-white/70 transition-colors hover:bg-charja-white/10 hover:text-charja-white"
          >
            <Paperclip className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setListening((v) => !v)}
            aria-label="Voice input"
            className={cn(
              "rounded-[10px] p-1.5 transition-colors",
              listening
                ? "bg-charja-teal/25 text-charja-teal"
                : "text-charja-white/70 hover:bg-charja-white/10 hover:text-charja-white"
            )}
          >
            <Mic className="h-4 w-4" />
          </button>
        </div>

        <button
          type="submit"
          disabled={!input.trim() || isStreaming}
          aria-label="Send message"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-charja-teal text-charja-white shadow-[0_0_20px_rgba(13,148,136,0.55)] transition-all hover:bg-charja-teal/90 disabled:bg-charja-white/15 disabled:text-charja-white/45 disabled:shadow-none"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
    </form>
  );

  if (isEmpty) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-5.5rem)] w-full max-w-[760px] flex-col items-center justify-center py-6">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="flex w-full flex-col items-center"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-charja-white/20 bg-charja-white/10 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_12px_32px_rgba(15,41,74,0.4)] backdrop-blur-xl">
            <Image
              src="/images/kollite-logo.png"
              alt="KOLLITE"
              width={48}
              height={48}
              className="h-11 w-11 object-contain"
            />
          </div>
          <h1 className="mt-5 text-center text-[32px] font-semibold tracking-tight text-charja-white sm:text-[36px]">
            How can I help today?
          </h1>

          <div className="mt-7 w-full">{composer}</div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendPrompt(prompt)}
                className="rounded-full border border-charja-white/15 bg-charja-white/8 px-3.5 py-1.5 text-xs text-charja-white/80 backdrop-blur-md transition-all hover:border-charja-teal/45 hover:bg-charja-white/15 hover:text-charja-white"
              >
                {prompt}
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-11rem)] w-full max-w-[760px] flex-col justify-between">
      <div className="space-y-6 pb-6 pt-4">
        {messages.map((msg) =>
          msg.role === "user" ? (
            <div key={msg.id} className="flex justify-end">
              <div className="max-w-[85%] rounded-[18px] border border-charja-white/15 bg-charja-white/12 px-4 py-2.5 text-[15px] leading-relaxed text-charja-white backdrop-blur-md">
                {msg.content}
              </div>
            </div>
          ) : (
            <div key={msg.id} className="group flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-charja-white/20 bg-charja-white/10 p-1 backdrop-blur-md">
                <Image
                  src="/images/kollite-logo.png"
                  alt="KOLLITE"
                  width={18}
                  height={18}
                  className="h-4 w-4 object-contain"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                {msg.agent && (
                  <p className="text-[11px] font-medium text-charja-teal">{msg.agent}</p>
                )}
                <p className="text-[15px] leading-relaxed text-charja-white/95">{msg.content}</p>
                {msg.suggestedRoute && (
                  <Link
                    href={msg.suggestedRoute.href}
                    className="inline-flex items-center gap-1.5 rounded-[10px] border border-charja-teal/40 bg-charja-teal/20 px-3 py-1.5 text-xs font-medium text-charja-white hover:bg-charja-teal/30"
                  >
                    {msg.suggestedRoute.label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                <div className="flex items-center gap-2 pt-1 text-charja-white/60 opacity-80 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.id, msg.content)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] hover:bg-charja-white/10 hover:text-charja-white"
                  >
                    {copiedId === msg.id ? (
                      <Check className="h-3 w-3 text-charja-teal" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copiedId === msg.id ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] hover:bg-charja-white/10 hover:text-charja-white"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Regenerate
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShare(msg.id, msg.content)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] hover:bg-charja-white/10 hover:text-charja-white"
                  >
                    {sharedId === msg.id ? (
                      <Check className="h-3 w-3 text-charja-teal" />
                    ) : (
                      <Share2 className="h-3 w-3" />
                    )}
                    {sharedId === msg.id ? "Shared" : "Share"}
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {isStreaming && (
          <div className="flex items-center gap-3 text-xs text-charja-white/75">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-charja-white/25 border-t-charja-teal" />
            <span>KOLLITE is thinking...</span>
          </div>
        )}
      </div>

      <div className="sticky bottom-[88px] z-20 pb-2">{composer}</div>
    </div>
  );
}
