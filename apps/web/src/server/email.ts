import type { DatabaseSync } from "node:sqlite";
import { newId, nowIso } from "./util";
import { securityEvent } from "./audit";

interface EmailInput {
  db: DatabaseSync;
  userId: string;
  to: string;
  kind: string;
  subject: string;
  text: string;
  link: string;
}

export interface EmailResult {
  delivered: boolean;
  developmentLink?: string;
}

/**
 * Email adapter. In development the message is stored in a local outbox and the
 * link is returned to the caller so verification can be tested without SMTP.
 * In production an optional generic webhook can deliver mail; if it is not
 * configured we record a security event instead of pretending delivery worked.
 */
export async function sendTransactionalEmail(input: EmailInput): Promise<EmailResult> {
  const isDev = process.env.NODE_ENV !== "production" || process.env.FOLLNEXA_DEV_EMAILS === "true";
  if (isDev) {
    input.db
      .prepare("INSERT INTO dev_outbox (id, user_id, kind, link, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(newId(), input.userId, input.kind, input.link, nowIso());
    console.info(`[mail:dev] ${input.kind} email for user ${input.userId} stored in dev outbox`);
    return { delivered: true, developmentLink: input.link };
  }

  const webhook = process.env.FOLLNEXA_EMAIL_WEBHOOK_URL;
  if (!webhook) {
    securityEvent(input.db, {
      userId: input.userId,
      type: "email_delivery_unconfigured",
      severity: "medium",
      metadata: { kind: input.kind },
    });
    return { delivered: false };
  }

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(process.env.FOLLNEXA_EMAIL_WEBHOOK_SECRET
          ? { authorization: `Bearer ${process.env.FOLLNEXA_EMAIL_WEBHOOK_SECRET}` }
          : {}),
      },
      body: JSON.stringify({
        to: input.to,
        subject: input.subject,
        text: `${input.text}\n\n${input.link}`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`webhook_${response.status}`);
    return { delivered: true };
  } catch {
    securityEvent(input.db, {
      userId: input.userId,
      type: "email_delivery_failed",
      severity: "medium",
      metadata: { kind: input.kind },
    });
    return { delivered: false };
  }
}
