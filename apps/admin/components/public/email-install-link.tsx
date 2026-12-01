"use client";

import { useState, type FormEvent } from "react";
import { browserMutationInit } from "@/lib/api/client";
import { capturePostHogEvent } from "@/lib/posthog/client";

/** Phones only: a reader who can't install from here asks for the link by email. Closed until tapped. */
export function EmailInstallLink({ postSlug }: { postSlug: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setState("sending");
    try {
      const response = await fetch("/api/blog/install-link", browserMutationInit("POST", { email, post: postSlug }));
      if (!response.ok) throw new Error(String(response.status));
      setState("sent");
      capturePostHogEvent("blog_install_link_sent", { post: postSlug });
    } catch {
      setState("error");
    }
  }

  return (
    <div className="mt-4 text-[0.9375rem] sm:hidden">
      {state === "sent" ? (
        <p className="font-medium text-foreground" role="status">Sent to {email}.</p>
      ) : open ? (
        <form onSubmit={submit} className="flex gap-2">
          <label className="sr-only" htmlFor="install-link-email">Your email</label>
          <input id="install-link-email" type="email" required autoFocus value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" className="min-w-0 flex-1 border border-border bg-white px-3 py-2" />
          <button type="submit" disabled={state === "sending"} className="public-btn public-btn-outline rounded-none font-semibold disabled:opacity-60">
            {state === "sending" ? "Sending…" : "Send"}
          </button>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="text-foreground underline decoration-border underline-offset-4">
          On your phone? Email me the link.
        </button>
      )}
      {state === "error" ? <p className="mt-2 text-sm text-[#b42318]" role="alert">That didn’t send. Try again in a minute.</p> : null}
    </div>
  );
}
