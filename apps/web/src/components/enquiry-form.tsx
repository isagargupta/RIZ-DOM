"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

export function EnquiryForm({
  labels,
  listingSlug,
}: {
  listingSlug?: string;
  labels: {
    name: string;
    email: string;
    phone: string;
    city: string;
    message: string;
    submit: string;
    accepted: string;
    invalid: string;
    requestViewing: string;
    preferredViewing: string;
  };
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData(event.currentTarget);
    const preferred = String(form.get("preferredViewingAt") || "").trim();
    const response = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        phone: form.get("phone") || undefined,
        city: form.get("city") || undefined,
        message: form.get("message"),
        listingSlug,
        requestViewing: form.get("requestViewing") === "on",
        preferredViewingAt: preferred ? new Date(preferred).toISOString() : undefined,
      }),
    });
    setPending(false);
    setStatus(response.ok ? labels.accepted : labels.invalid);
    if (response.ok) event.currentTarget.reset();
  }

  return (
    <form onSubmit={onSubmit} className="rz-panel">
      <div className="rz-field">
        <label className="rz-label" htmlFor="name">
          {labels.name}
        </label>
        <input className="rz-input" id="name" name="name" required />
      </div>
      <div className="rz-field">
        <label className="rz-label" htmlFor="email">
          {labels.email}
        </label>
        <input className="rz-input" id="email" name="email" type="email" required />
      </div>
      <div className="rz-field">
        <label className="rz-label" htmlFor="phone">
          {labels.phone}
        </label>
        <input className="rz-input" id="phone" name="phone" />
      </div>
      <div className="rz-field">
        <label className="rz-label" htmlFor="city">
          {labels.city}
        </label>
        <input className="rz-input" id="city" name="city" />
      </div>
      <div className="rz-field">
        <label className="rz-label" htmlFor="message">
          {labels.message}
        </label>
        <textarea className="rz-textarea" id="message" name="message" rows={5} required />
      </div>
      <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input type="checkbox" name="requestViewing" />
        {labels.requestViewing}
      </label>
      <div className="rz-field">
        <label className="rz-label" htmlFor="preferredViewingAt">
          {labels.preferredViewing}
        </label>
        <input className="rz-input" id="preferredViewingAt" name="preferredViewingAt" type="datetime-local" />
      </div>
      <Button type="submit" variant="accent" disabled={pending}>
        {labels.submit}
      </Button>
      {status ? <p role="status">{status}</p> : null}
    </form>
  );
}
