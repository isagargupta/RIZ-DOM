"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

type MessageRow = {
  id: string;
  subject: string;
  body: string;
  authorKind: string;
  createdAt: string;
  replies: { id: string; body: string; authorKind: string; createdAt: string }[];
};

export function MessageConsole({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    empty: string;
    subject: string;
    body: string;
    send: string;
  };
}) {
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");
  const [status, setStatus] = useState<string | null>(null);

  async function refresh() {
    const response = await fetch("/api/messages");
    const body = (await response.json()) as { messages?: MessageRow[]; persistence?: string };
    setMessages(body.messages ?? []);
    setPersistence(body.persistence ?? "unknown");
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        subject: form.get("subject"),
        body: form.get("body"),
      }),
    });
    setStatus(response.ok ? "ok" : "error");
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Button type="button" variant="ghost" onClick={() => void refresh()}>
          {labels.refresh}
        </Button>
        <span className="rz-muted">
          {persistence === "postgres" ? labels.persisted : labels.dbUnavailable}
        </span>
      </div>
      <form onSubmit={onSubmit} className="rz-panel" style={{ display: "grid", gap: 12 }}>
        <input className="rz-input" name="subject" placeholder={labels.subject} required />
        <textarea className="rz-textarea" name="body" placeholder={labels.body} rows={4} required />
        <Button type="submit" variant="accent">
          {labels.send}
        </Button>
        {status === "ok" ? <p role="status">OK</p> : null}
      </form>
      {messages.length === 0 ? (
        <p>{labels.empty}</p>
      ) : (
        messages.map((message) => (
          <article className="rz-panel" key={message.id}>
            <h2>{message.subject}</h2>
            <p className="rz-muted">
              {message.authorKind} · {message.createdAt}
            </p>
            <p>{message.body}</p>
            {message.replies.map((reply) => (
              <p key={reply.id} className="rz-muted">
                ← {reply.authorKind}: {reply.body}
              </p>
            ))}
          </article>
        ))
      )}
    </div>
  );
}
