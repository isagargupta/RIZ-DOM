"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  audience: string;
  publishedAt: string | null;
};

export function AnnouncementList({
  labels,
}: {
  labels: { refresh: string; persisted: string; dbUnavailable: string; empty: string };
}) {
  const [items, setItems] = useState<AnnouncementRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");

  async function refresh() {
    const response = await fetch("/api/announcements");
    const body = (await response.json()) as {
      announcements?: AnnouncementRow[];
      persistence?: string;
    };
    setItems(body.announcements ?? []);
    setPersistence(body.persistence ?? "unknown");
  }

  useEffect(() => {
    void refresh();
  }, []);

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
      {items.length === 0 ? (
        <p>{labels.empty}</p>
      ) : (
        items.map((item) => (
          <article className="rz-panel" key={item.id}>
            <h2>{item.title}</h2>
            <p className="rz-muted">
              {item.audience} · {item.publishedAt}
            </p>
            <p>{item.body}</p>
          </article>
        ))
      )}
    </div>
  );
}
