import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@usejunction/db";
import { Resend } from "resend";
import { installLinkEmail, readEmail, readPostSlug } from "@/lib/public/blog-leads";
import { limitedJson } from "@/lib/security/http";
import { enforceRateLimit } from "@/lib/security/rate-limit";

/**
 * Emails the install steps to a reader who found us on a phone. The email's text is fixed, so the
 * form can't be used to send anything else, and it's rate limited per IP.
 */
export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, { key: "blog-install-link", limit: 3, windowSeconds: 600 });
  if (limited !== true) return limited;
  const parsed = await limitedJson(request, 4 * 1024);
  if (!parsed.ok) return parsed.response;
  const body = (parsed.data ?? {}) as Record<string, unknown>;

  const email = readEmail(body.email);
  if (!email) return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
  const post = readPostSlug(body.post);

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "Email isn’t set up on this server." }, { status: 503 });
  }
  await prisma.planInterest.create({ data: { plan: "install-link", email, message: `From /blog/${post}` } });
  const { subject, text } = installLinkEmail();
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({ from: process.env.AUTH_EMAIL_FROM ?? "UseJunction <auth@usejunction.dev>", to: email, subject, text });
  if (error) return NextResponse.json({ error: "Could not send the email." }, { status: 502 });
  return NextResponse.json({ ok: true });
}
