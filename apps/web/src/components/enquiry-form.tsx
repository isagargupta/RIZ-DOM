"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

export function EnquiryForm({
  labels,
}: {
  labels: {
    name: string;
    email: string;
    city: string;
    message: string;
    submit: string;
    accepted: string;
    invalid: string;
  };
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        city: form.get("city") || undefined,
        message: form.get("message"),
      }),
    });
    setPending(false);
    setStatus(response.ok ? labels.accepted : labels.invalid);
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
      <Button type="submit" variant="accent" disabled={pending}>
        {labels.submit}
      </Button>
      {status ? <p role="status">{status}</p> : null}
    </form>
  );
}
