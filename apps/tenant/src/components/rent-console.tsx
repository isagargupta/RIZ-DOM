"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type InvoiceRow = {
  id: string;
  amountMinor: number;
  paidAmountMinor: number;
  currency: string;
  status: string;
  dueAt: string;
  periodStart: string;
  periodEnd: string;
  property: { name: string };
  payments: { id: string; providerRef: string; status: string; provider: string; redirectUrl: string | null }[];
};

function money(amountMinor: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : "en-GB", {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}

export function RentConsole({
  locale,
  labels,
}: {
  locale: string;
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    serverConfirmNote: string;
    noInvoices: string;
    status: string;
    due: string;
    pay: string;
    confirmMock: string;
    open: string;
  };
}) {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refresh() {
    const response = await fetch("/api/rent/invoices");
    const body = (await response.json()) as { invoices?: InvoiceRow[]; persistence?: string };
    setInvoices(body.invoices ?? []);
    setPersistence(body.persistence ?? "unknown");
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function startPayment(invoiceId: string) {
    setBusyId(invoiceId);
    setMessage(null);
    const response = await fetch("/api/rent/pay", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ invoiceId }),
    });
    const body = (await response.json()) as {
      payment?: { providerRef: string; provider: string; redirectUrl: string | null };
      error?: { message?: string };
    };
    if (!response.ok) {
      setMessage(body.error?.message ?? "Error");
      setBusyId(null);
      return;
    }
    if (body.payment?.redirectUrl) {
      setMessage(`${labels.open}: ${body.payment.redirectUrl}`);
    } else {
      setMessage(labels.persisted);
    }
    await refresh();
    setBusyId(null);
  }

  async function confirmMock(providerRef: string) {
    setBusyId(providerRef);
    const response = await fetch("/api/rent/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ providerRef, source: "mock_server" }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    setMessage(response.ok ? labels.persisted : (body.error?.message ?? "Error"));
    await refresh();
    setBusyId(null);
  }

  return (
    <div className="rz-stack">
      <p className="rz-muted">{labels.serverConfirmNote}</p>
      <div className="rz-row">
        <Button type="button" onClick={() => void refresh()}>
          {labels.refresh}
        </Button>
        <span className="rz-muted">{persistence}</span>
        {persistence === "unavailable" ? <span className="rz-muted">{labels.dbUnavailable}</span> : null}
      </div>
      {message ? (
        <p role="status" className="rz-muted">
          {message}
        </p>
      ) : null}
      {invoices.length === 0 ? (
        <p className="rz-muted">{labels.noInvoices}</p>
      ) : (
        <ul className="rz-stack">
          {invoices.map((invoice) => {
            const open = ["ISSUED", "PARTIALLY_PAID", "OVERDUE"].includes(invoice.status);
            const latest = invoice.payments[0];
            return (
              <li key={invoice.id} className="rz-stack">
                <strong>{invoice.property.name}</strong>
                <span>
                  {money(invoice.paidAmountMinor, invoice.currency, locale)} /{" "}
                  {money(invoice.amountMinor, invoice.currency, locale)} · {labels.status}: {invoice.status}
                </span>
                <span className="rz-muted">
                  {labels.due}: {new Date(invoice.dueAt).toLocaleDateString(locale === "pl" ? "pl-PL" : "en-GB")}
                </span>
                {open ? (
                  <Button type="button" disabled={busyId === invoice.id} onClick={() => void startPayment(invoice.id)}>
                    {labels.pay}
                  </Button>
                ) : null}
                {latest && latest.provider === "MOCK" && latest.status !== "SUCCEEDED" ? (
                  <Button
                    type="button"
                    disabled={busyId === latest.providerRef}
                    onClick={() => void confirmMock(latest.providerRef)}
                  >
                    {labels.confirmMock}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
