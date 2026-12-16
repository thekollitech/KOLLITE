"use client";

import * as React from "react";
import { FolderTree, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const REPO_FILES: Record<string, string[]> = {
  "report.ts": [
    "type Finding = {",
    "  title: string;",
    "  source?: string;",
    "};",
    "",
    "export function buildSummary(items: Finding[]) {",
    "  return items.map(({ title, source }) => ({",
    "    title: title.trim(),",
    '    source: source ?? "Unverified",',
    "  }));",
    "}"
  ],
  "report.test.ts": [
    'import { buildSummary } from "../src/report";',
    "",
    'test("marks missing source as Unverified", () => {',
    '  const out = buildSummary([{ title: " Pricing " }]);',
    '  expect(out[0]).toEqual({ title: "Pricing", source: "Unverified" });',
    "});"
  ],
  "package.json": [
    "{",
    '  "name": "reporting-utils",',
    '  "version": "1.2.0",',
    '  "scripts": { "test": "vitest run", "typecheck": "tsc --noEmit" }',
    "}"
  ]
};

export function StudioView() {
  const [activeFile, setActiveFile] = React.useState("report.ts");
  const [showExplorer, setShowExplorer] = React.useState(true);
  const [showTerminal, setShowTerminal] = React.useState(false);
  const [diffOpen, setDiffOpen] = React.useState(false);
  const [merged, setMerged] = React.useState(false);

  const lines = REPO_FILES[activeFile] ?? REPO_FILES["report.ts"]!;

  return (
    <div className="mx-auto max-w-5xl space-y-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-charja-white">Studio</h1>
          <p className="text-xs text-charja-white/75">reporting-utils · draft/report-summary</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowExplorer((v) => !v)}>
            <FolderTree className="h-3.5 w-3.5" />
            Files
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowTerminal((v) => !v)}>
            <Terminal className="h-3.5 w-3.5" />
            Terminal
          </Button>
          <Button variant="primary" size="sm" onClick={() => setDiffOpen(true)}>
            {merged ? "Merged" : "Review merge"}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[20px] bg-charja-navy p-4 text-charja-white shadow-glass">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {showExplorer && (
            <div className="border-b border-charja-white/10 pb-3 md:col-span-3 md:border-b-0 md:border-r md:pb-0 md:pr-3">
              {(["report.ts", "report.test.ts", "package.json"] as const).map((file) => (
                <button
                  key={file}
                  type="button"
                  onClick={() => setActiveFile(file)}
                  className={cn(
                    "block w-full rounded-[8px] px-3 py-1.5 text-left text-xs",
                    activeFile === file
                      ? "bg-charja-teal font-semibold text-charja-white"
                      : "text-charja-white/80 hover:bg-charja-white/10"
                  )}
                >
                  {file}
                </button>
              ))}
            </div>
          )}

          <div className={showExplorer ? "md:col-span-9" : "md:col-span-12"}>
            <div className="rounded-[12px] bg-charja-ink/40 p-4 font-mono text-xs leading-6">
              {lines.map((line, i) => {
                const highlight = activeFile === "report.ts" && i === 8;
                return (
                  <div
                    key={i}
                    className={cn("flex gap-4 rounded px-2", highlight && "bg-charja-teal/25")}
                  >
                    <span className="select-none text-charja-white/40">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="whitespace-pre">{line}</span>
                  </div>
                );
              })}
            </div>

            {showTerminal && (
              <div className="mt-3 rounded-[10px] border border-charja-white/10 bg-charja-ink/60 p-3 font-mono text-xs text-charja-white/85">
                ✓ 4 tests passed · 1 suite · Type check passed
              </div>
            )}
          </div>
        </div>
      </div>

      <GlassDialog
        open={diffOpen}
        onClose={() => setDiffOpen(false)}
        title="Merge review: draft/report-summary"
        description="2 files changed · 4 tests passed"
      >
        <div className="rounded-[12px] bg-charja-navy p-4 font-mono text-xs text-charja-white">
          <p className="text-charja-white/60">- source: source ?? &quot;&quot;,</p>
          <p className="text-charja-teal">+ source: source ?? &quot;Unverified&quot;,</p>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setDiffOpen(false)}>
            Close
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setMerged(true);
              setDiffOpen(false);
            }}
          >
            Approve merge
          </Button>
        </div>
      </GlassDialog>
    </div>
  );
}
