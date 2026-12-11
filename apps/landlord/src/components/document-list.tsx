"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type DocumentRow = {
  id: string;
  title: string;
  kind: string;
  storageKey: string;
  property: { name: string } | null;
};

export function DocumentList({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    empty: string;
    metaOnly: string;
  };
}) {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");

  async function refresh() {
    const response = await fetch("/api/documents");
    const body = (await response.json()) as { documents?: DocumentRow[]; persistence?: string };
    setDocuments(body.documents ?? []);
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
      <p className="rz-muted">{labels.metaOnly}</p>
      {documents.length === 0 ? (
        <p>{labels.empty}</p>
      ) : (
        documents.map((document) => (
          <section className="rz-panel" key={document.id}>
            <h2>{document.title}</h2>
            <p>
              {document.kind}
              {document.property ? ` · ${document.property.name}` : ""}
            </p>
            <p className="rz-muted">{document.storageKey}</p>
          </section>
        ))
      )}
    </div>
  );
}
