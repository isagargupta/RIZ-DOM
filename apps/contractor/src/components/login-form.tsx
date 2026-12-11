"use client";

import { useState } from "react";
import { Button } from "@rizdom/ui";

export function LoginForm({
  roles,
  continueLabel,
  locale,
  homePath,
  failedLabel,
}: {
  roles: { role: string; label: string }[];
  continueLabel: string;
  locale: string;
  homePath: string;
  failedLabel: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function signIn(role: string) {
    setPending(true);
    setError(null);
    const response = await fetch("/api/auth/dev-session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role, locale }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json()) as { error?: { message?: string } };
      setError(body.error?.message ?? failedLabel);
      return;
    }
    window.location.href = homePath;
  }

  return (
    <div className="rz-role-list">
      {roles.map((item) => (
        <Button
          key={item.role}
          type="button"
          variant="primary"
          disabled={pending}
          onClick={() => signIn(item.role)}
        >
          {continueLabel} {item.label}
        </Button>
      ))}
      {error ? (
        <p className="rz-status" data-tone="danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
