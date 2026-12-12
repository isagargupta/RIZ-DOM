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
  const [ok, setOk] = useState(false);
  const [pending, setPending] = useState(false);
  const [wantViewing, setWantViewing] = useState(false);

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
        requestViewing: wantViewing,
        preferredViewingAt:
          wantViewing && preferred ? new Date(preferred).toISOString() : undefined,
      }),
    });
    setPending(false);
    setOk(response.ok);
    setStatus(response.ok ? labels.accepted : labels.invalid);
    if (response.ok) {
      event.currentTarget.reset();
      setWantViewing(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="rz-form-card">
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
      <label className="rz-check-row">
        <input
          type="checkbox"
          name="requestViewing"
          checked={wantViewing}
          onChange={(event) => setWantViewing(event.target.checked)}
        />
        {labels.requestViewing}
      </label>
      {wantViewing ? (
        <div className="rz-field">
          <label className="rz-label" htmlFor="preferredViewingAt">
            {labels.preferredViewing}
          </label>
          <input
            className="rz-input"
            id="preferredViewingAt"
            name="preferredViewingAt"
            type="datetime-local"
          />
        </div>
      ) : null}
      <Button type="submit" variant="accent" disabled={pending}>
        {labels.submit}
      </Button>
      {status ? (
        <p className="rz-status" data-tone={ok ? undefined : "danger"} role="status">
          {status}
        </p>
      ) : null}
    </form>
  );
}
