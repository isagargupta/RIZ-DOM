"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

type AnnouncementRow = {
  id: string;
  title: string;
  audience: string;
  publishedAt: string | null;
};
type MessageRow = {
  id: string;
  subject: string;
  authorKind: string;
  body: string;
};

export function PortalCommsConsole({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    createAnnouncement: string;
    title: string;
    body: string;
    audience: string;
    announcements: string;
    messages: string;
    reply: string;
    emptyAnnouncements: string;
    emptyMessages: string;
  };
}) {
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");

  async function refresh() {
    const [aRes, mRes] = await Promise.all([
      fetch("/api/announcements"),
      fetch("/api/portal-messages"),
    ]);
    const aBody = (await aRes.json()) as {
      announcements?: AnnouncementRow[];
      persistence?: string;
    };
    const mBody = (await mRes.json()) as { messages?: MessageRow[] };
    setAnnouncements(aBody.announcements ?? []);
    setMessages(mBody.messages ?? []);
    setPersistence(aBody.persistence ?? "unknown");
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function createAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/announcements", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        body: form.get("body"),
        audience: form.get("audience"),
        publish: true,
      }),
    });
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  async function reply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/portal-messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        subject: form.get("subject") || "Staff reply",
        body: form.get("body"),
        parentId: form.get("parentId"),
      }),
    });
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Button type="button" variant="ghost" onClick={() => void refresh()}>
          {labels.refresh}
        </Button>
        <span className="rz-muted">
          {persistence === "postgres" ? labels.persisted : labels.dbUnavailable}
        </span>
      </div>

      <form onSubmit={createAnnouncement} className="rz-panel" style={{ display: "grid", gap: 12 }}>
        <h2>{labels.createAnnouncement}</h2>
        <input className="rz-input" name="title" placeholder={labels.title} required />
        <textarea className="rz-textarea" name="body" placeholder={labels.body} rows={3} required />
        <select className="rz-input" name="audience" defaultValue="ALL_PORTALS">
          <option value="ALL_PORTALS">ALL_PORTALS</option>
          <option value="LANDLORDS">LANDLORDS</option>
          <option value="TENANTS">TENANTS</option>
        </select>
        <Button type="submit" variant="accent">
          {labels.createAnnouncement}
        </Button>
      </form>

      <section className="rz-panel">
        <h2>{labels.announcements}</h2>
        {announcements.length === 0 ? (
          <p>{labels.emptyAnnouncements}</p>
        ) : (
          announcements.map((item) => (
            <p key={item.id}>
              <strong>{item.title}</strong> · {item.audience} · {item.publishedAt ?? "draft"}
            </p>
          ))
        )}
      </section>

      <section className="rz-panel">
        <h2>{labels.messages}</h2>
        {messages.length === 0 ? (
          <p>{labels.emptyMessages}</p>
        ) : (
          messages.map((message) => (
            <div key={message.id} style={{ marginBottom: 12 }}>
              <p>
                <strong>{message.subject}</strong> · {message.authorKind}
              </p>
              <p>{message.body}</p>
            </div>
          ))
        )}
        <form onSubmit={reply} style={{ display: "grid", gap: 8, marginTop: 12 }}>
          <select className="rz-input" name="parentId" required defaultValue="">
            <option value="" disabled>
              {labels.reply}
            </option>
            {messages.map((message) => (
              <option key={message.id} value={message.id}>
                {message.subject}
              </option>
            ))}
          </select>
          <input className="rz-input" name="subject" placeholder={labels.title} />
          <textarea className="rz-textarea" name="body" placeholder={labels.body} rows={3} required />
          <Button type="submit" variant="accent">
            {labels.reply}
          </Button>
        </form>
      </section>
    </div>
  );
}
