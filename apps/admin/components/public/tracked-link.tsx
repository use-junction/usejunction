"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { capturePostHogEvent } from "@/lib/posthog/client";

type TrackedLinkProps = ComponentProps<typeof Link> & {
  event: string;
  properties: Record<string, string | number>;
};

/** A Link that sends a PostHog event when clicked, so server components can track their calls to action. */
export function TrackedLink({ event, properties, onClick, ...props }: TrackedLinkProps) {
  return (
    <Link
      {...props}
      onClick={(clickEvent) => {
        capturePostHogEvent(event, properties);
        onClick?.(clickEvent);
      }}
    />
  );
}
