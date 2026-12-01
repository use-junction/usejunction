"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { capturePostHogEvent } from "@/lib/posthog/client";

/** A shell command inside a sentence, with a small copy button. */
export function CopyCommand({ value, event, properties }: { value: string; event: string; properties: Record<string, string | number> }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      capturePostHogEvent(event, properties);
    } catch {
      // Clipboard can be blocked; the text is still on screen to select.
    }
  }

  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap border border-border bg-white py-0.5 pl-2 pr-1 align-baseline">
      <code className="font-mono text-[0.875rem] text-foreground">{value}</code>
      <button type="button" onClick={copy} aria-label={copied ? "Copied" : `Copy ${value}`} className="p-1 text-muted-foreground hover:text-foreground">
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </span>
  );
}
