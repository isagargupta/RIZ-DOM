"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

type TenancyOption = {
  id: string;
  rentAmountMinor: number;
  currency: string;
  property: { id: string; name: string };
};
type PropertyOption = { id: string; name: string };
type LandlordOption = { id: string; legalName: string; user: { displayName: string } };
type InvoiceRow = {
  id: string;
  amountMinor: number;
  paidAmountMinor: number;
  currency: string;
  status: string;
  dueAt: string;
  property: { name: string };
  payments: { id: string; providerRef: string; status: string; provider: string }[];
};
type FeeRow = {
  id: string;
  amountMinor: number;
  currency: string;
  description: string;
  property: { name: string };
};
type ExpenseRow = {
  id: string;
  amountMinor: number;
  currency: string;
  category: string;
  description: string;
  status: string;
  property: { name: string };
};
type StatementRow = {
  id: string;
  periodStart: string;
  periodEnd: string;
  netPayableMinor: number;
  totalRentMinor: number;
  totalFeesMinor: number;
  totalExpensesMinor: number;
  currency: string;
  status: string;
  landlord: { legalName: string };
};
type LedgerRow = {
  id: string;
  amountMinor: number;
  currency: string;
  memo: string | null;
  status: string;
  account: { kind: string; name: string };
};

function money(amountMinor: number, currency: string) {
  return `${(amountMinor / 100).toFixed(2)} ${currency}`;
}

export function FinanceConsole({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    separationNote: string;
    invoicesTitle: string;
    issueInvoice: string;
    selectTenancy: string;
    periodStart: string;
    periodEnd: string;
    amountMinor: string;
    noInvoices: string;
    feesTitle: string;
    recordFee: string;
    selectProperty: string;
    selectLandlord: string;
    feeDescription: string;
    expensesTitle: string;
    recordExpense: string;
    category: string;
    expenseDescription: string;
    statementsTitle: string;
    generateStatement: string;
    noStatements: string;
    ledgerTitle: string;
    confirmPayment: string;
    providerRef: string;
    paid: string;
    status: string;
  };
}) {
  const [tenancies, setTenancies] = useState<TenancyOption[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [landlords, setLandlords] = useState<LandlordOption[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [fees, setFees] = useState<FeeRow[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [statements, setStatements] = useState<StatementRow[]>([]);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    const [overviewRes, invoiceRes, feeMetaRes] = await Promise.all([
      fetch("/api/finance/overview"),
      fetch("/api/finance/invoices"),
      fetch("/api/finance/fees"),
    ]);
    const overview = (await overviewRes.json()) as {
      invoices?: InvoiceRow[];
      fees?: FeeRow[];
      expenses?: ExpenseRow[];
      statements?: StatementRow[];
      ledger?: LedgerRow[];
      persistence?: string;
    };
    const invoiceBody = (await invoiceRes.json()) as {
      invoices?: InvoiceRow[];
      tenancies?: TenancyOption[];
      persistence?: string;
    };
    const feeMeta = (await feeMetaRes.json()) as {
      properties?: PropertyOption[];
      landlords?: LandlordOption[];
    };
    setInvoices(invoiceBody.invoices ?? overview.invoices ?? []);
    setTenancies(invoiceBody.tenancies ?? []);
    setProperties(feeMeta.properties ?? []);
    setLandlords(feeMeta.landlords ?? []);
    setFees(overview.fees ?? []);
    setExpenses(overview.expenses ?? []);
    setStatements(overview.statements ?? []);
    setLedger(overview.ledger ?? []);
    setPersistence(overview.persistence ?? invoiceBody.persistence ?? "unknown");
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function onIssueInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/finance/invoices", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tenancyId: form.get("tenancyId"),
        periodStart: form.get("periodStart"),
        periodEnd: form.get("periodEnd"),
        amountMinor: form.get("amountMinor")
          ? Number(form.get("amountMinor"))
          : undefined,
        issue: true,
      }),
    });
    setMessage(response.ok ? labels.persisted : ((await response.json()) as { error?: { message?: string } }).error?.message ?? "Error");
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  async function onFee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/finance/fees", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        propertyId: form.get("propertyId"),
        landlordProfileId: form.get("landlordProfileId") || undefined,
        periodStart: form.get("periodStart"),
        periodEnd: form.get("periodEnd"),
        amountMinor: Number(form.get("amountMinor")),
        description: form.get("description"),
      }),
    });
    setMessage(response.ok ? labels.persisted : ((await response.json()) as { error?: { message?: string } }).error?.message ?? "Error");
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  async function onExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/finance/expenses", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        propertyId: form.get("propertyId"),
        amountMinor: Number(form.get("amountMinor")),
        category: form.get("category"),
        description: form.get("description"),
        post: true,
      }),
    });
    setMessage(response.ok ? labels.persisted : ((await response.json()) as { error?: { message?: string } }).error?.message ?? "Error");
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  async function onStatement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/finance/statements", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        landlordProfileId: form.get("landlordProfileId"),
        periodStart: form.get("periodStart"),
        periodEnd: form.get("periodEnd"),
        issue: true,
      }),
    });
    setMessage(response.ok ? labels.persisted : ((await response.json()) as { error?: { message?: string } }).error?.message ?? "Error");
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  async function onConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/finance/payments/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        providerRef: form.get("providerRef"),
        source: "provider_callback",
      }),
    });
    setMessage(response.ok ? labels.persisted : ((await response.json()) as { error?: { message?: string } }).error?.message ?? "Error");
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  return (
    <div className="rz-stack">
      <p className="rz-muted">{labels.separationNote}</p>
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

      <section className="rz-stack">
        <h2>{labels.invoicesTitle}</h2>
        <form className="rz-stack" onSubmit={onIssueInvoice}>
          <select className="rz-input" name="tenancyId" required defaultValue="">
            <option value="" disabled>
              {labels.selectTenancy}
            </option>
            {tenancies.map((tenancy) => (
              <option key={tenancy.id} value={tenancy.id}>
                {tenancy.property.name} — {money(tenancy.rentAmountMinor, tenancy.currency)}
              </option>
            ))}
          </select>
          <input className="rz-input" name="periodStart" type="date" required aria-label={labels.periodStart} />
          <input className="rz-input" name="periodEnd" type="date" required aria-label={labels.periodEnd} />
          <input className="rz-input" name="amountMinor" type="number" placeholder={labels.amountMinor} />
          <Button type="submit">{labels.issueInvoice}</Button>
        </form>
        {invoices.length === 0 ? (
          <p className="rz-muted">{labels.noInvoices}</p>
        ) : (
          <ul className="rz-stack">
            {invoices.map((invoice) => (
              <li key={invoice.id}>
                <strong>{invoice.property.name}</strong> — {labels.status}: {invoice.status} —{" "}
                {money(invoice.paidAmountMinor, invoice.currency)} / {money(invoice.amountMinor, invoice.currency)}
                {invoice.payments[0] ? (
                  <span className="rz-muted">
                    {" "}
                    · {invoice.payments[0].provider} {invoice.payments[0].providerRef} ({invoice.payments[0].status})
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rz-stack">
        <h2>{labels.feesTitle}</h2>
        <form className="rz-stack" onSubmit={onFee}>
          <select className="rz-input" name="propertyId" required defaultValue="">
            <option value="" disabled>
              {labels.selectProperty}
            </option>
            {properties.map((property) => (
              <option key={property.id} value={property.id}>
                {property.name}
              </option>
            ))}
          </select>
          <select className="rz-input" name="landlordProfileId" defaultValue="">
            <option value="">{labels.selectLandlord}</option>
            {landlords.map((landlord) => (
              <option key={landlord.id} value={landlord.id}>
                {landlord.legalName}
              </option>
            ))}
          </select>
          <input className="rz-input" name="periodStart" type="date" required />
          <input className="rz-input" name="periodEnd" type="date" required />
          <input className="rz-input" name="amountMinor" type="number" required placeholder={labels.amountMinor} />
          <input className="rz-input" name="description" required placeholder={labels.feeDescription} />
          <Button type="submit">{labels.recordFee}</Button>
        </form>
        <ul className="rz-stack">
          {fees.map((fee) => (
            <li key={fee.id}>
              {fee.property.name}: {money(fee.amountMinor, fee.currency)} — {fee.description}
            </li>
          ))}
        </ul>
      </section>

      <section className="rz-stack">
        <h2>{labels.expensesTitle}</h2>
        <form className="rz-stack" onSubmit={onExpense}>
          <select className="rz-input" name="propertyId" required defaultValue="">
            <option value="" disabled>
              {labels.selectProperty}
            </option>
            {properties.map((property) => (
              <option key={property.id} value={property.id}>
                {property.name}
              </option>
            ))}
          </select>
          <input className="rz-input" name="category" required placeholder={labels.category} />
          <input className="rz-input" name="amountMinor" type="number" required placeholder={labels.amountMinor} />
          <input className="rz-input" name="description" required placeholder={labels.expenseDescription} />
          <Button type="submit">{labels.recordExpense}</Button>
        </form>
        <ul className="rz-stack">
          {expenses.map((expense) => (
            <li key={expense.id}>
              {expense.property.name}: {expense.category} {money(expense.amountMinor, expense.currency)} ({expense.status})
            </li>
          ))}
        </ul>
      </section>

      <section className="rz-stack">
        <h2>{labels.statementsTitle}</h2>
        <form className="rz-stack" onSubmit={onStatement}>
          <select className="rz-input" name="landlordProfileId" required defaultValue="">
            <option value="" disabled>
              {labels.selectLandlord}
            </option>
            {landlords.map((landlord) => (
              <option key={landlord.id} value={landlord.id}>
                {landlord.legalName}
              </option>
            ))}
          </select>
          <input className="rz-input" name="periodStart" type="date" required />
          <input className="rz-input" name="periodEnd" type="date" required />
          <Button type="submit">{labels.generateStatement}</Button>
        </form>
        {statements.length === 0 ? (
          <p className="rz-muted">{labels.noStatements}</p>
        ) : (
          <ul className="rz-stack">
            {statements.map((statement) => (
              <li key={statement.id}>
                {statement.landlord.legalName}: {money(statement.netPayableMinor, statement.currency)} (
                {labels.paid} {money(statement.totalRentMinor, statement.currency)} − fees{" "}
                {money(statement.totalFeesMinor, statement.currency)} − expenses{" "}
                {money(statement.totalExpensesMinor, statement.currency)})
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rz-stack">
        <h2>{labels.confirmPayment}</h2>
        <form className="rz-stack" onSubmit={onConfirm}>
          <input className="rz-input" name="providerRef" required placeholder={labels.providerRef} />
          <Button type="submit">{labels.confirmPayment}</Button>
        </form>
      </section>

      <section className="rz-stack">
        <h2>{labels.ledgerTitle}</h2>
        <ul className="rz-stack">
          {ledger.map((entry) => (
            <li key={entry.id}>
              {entry.account.kind}: {money(entry.amountMinor, entry.currency)} — {entry.memo ?? entry.account.name}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
