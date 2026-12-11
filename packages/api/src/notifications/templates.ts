export type TemplateLocale = "pl" | "en";

export type NotificationEventType =
  | "RENT_DUE"
  | "RENT_OVERDUE"
  | "LEASE_EXPIRY_SOON"
  | "MAINTENANCE_EMERGENCY"
  | "LANDLORD_STATEMENT_READY"
  | "LANDLORD_STATEMENT_MONTH_END"
  | "GENERIC";

type TemplateInput = {
  eventType: NotificationEventType;
  locale: TemplateLocale;
  displayName: string;
  payload?: Record<string, unknown>;
};

function str(payload: Record<string, unknown> | undefined, key: string, fallback = ""): string {
  const value = payload?.[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
}

export function renderNotificationTemplate(input: TemplateInput): {
  subject: string;
  body: string;
} {
  const { eventType, locale, displayName, payload } = input;
  const amount = str(payload, "amountLabel");
  const due = str(payload, "dueAt");
  const property = str(payload, "propertyName");
  const ticket = str(payload, "ticketTitle");
  const period = str(payload, "periodLabel");
  const endsOn = str(payload, "endsOn");

  if (locale === "en") {
    switch (eventType) {
      case "RENT_DUE":
        return {
          subject: `Rent due${property ? ` — ${property}` : ""}`,
          body: `Hello ${displayName},\n\nYour rent${amount ? ` of ${amount}` : ""} is due${due ? ` on ${due}` : ""}.\n\n— RIZDOM`,
        };
      case "RENT_OVERDUE":
        return {
          subject: `Rent overdue${property ? ` — ${property}` : ""}`,
          body: `Hello ${displayName},\n\nYour rent${amount ? ` of ${amount}` : ""} is overdue${due ? ` (was due ${due})` : ""}. Please pay as soon as possible.\n\n— RIZDOM`,
        };
      case "LEASE_EXPIRY_SOON":
        return {
          subject: `Lease ending soon${property ? ` — ${property}` : ""}`,
          body: `Hello ${displayName},\n\nYour lease${property ? ` at ${property}` : ""} ends soon${endsOn ? ` (${endsOn})` : ""}. The property manager has been notified.\n\n— RIZDOM`,
        };
      case "MAINTENANCE_EMERGENCY":
        return {
          subject: `Emergency maintenance${ticket ? ` — ${ticket}` : ""}`,
          body: `Hello ${displayName},\n\nAn emergency maintenance ticket was escalated${ticket ? `: ${ticket}` : ""}${property ? ` at ${property}` : ""}. Operations has been alerted.\n\n— RIZDOM`,
        };
      case "LANDLORD_STATEMENT_READY":
        return {
          subject: `Landlord statement ready${period ? ` — ${period}` : ""}`,
          body: `Hello ${displayName},\n\nYour landlord statement${period ? ` for ${period}` : ""} is ready in the portal.\n\n— RIZDOM`,
        };
      case "LANDLORD_STATEMENT_MONTH_END":
        return {
          subject: "Month-end statement reminder",
          body: `Hello ${displayName},\n\nMonth-end landlord statement generation is due${period ? ` for ${period}` : ""}. Finance can generate it in the operations dashboard.\n\n— RIZDOM`,
        };
      default:
        return {
          subject: str(payload, "subject", "RIZDOM notification"),
          body: str(payload, "body", `Hello ${displayName},\n\nYou have a new notification from RIZDOM.`),
        };
    }
  }

  switch (eventType) {
    case "RENT_DUE":
      return {
        subject: `Termin czynszu${property ? ` — ${property}` : ""}`,
        body: `Dzień dobry ${displayName},\n\nTwój czynsz${amount ? ` w kwocie ${amount}` : ""} jest wymagalny${due ? ` w dniu ${due}` : ""}.\n\n— RIZDOM`,
      };
    case "RENT_OVERDUE":
      return {
        subject: `Zaległy czynsz${property ? ` — ${property}` : ""}`,
        body: `Dzień dobry ${displayName},\n\nTwój czynsz${amount ? ` w kwocie ${amount}` : ""} jest zaległy${due ? ` (termin ${due})` : ""}. Prosimy o jak najszybszą płatność.\n\n— RIZDOM`,
      };
    case "LEASE_EXPIRY_SOON":
      return {
        subject: `Zbliżający się koniec najmu${property ? ` — ${property}` : ""}`,
        body: `Dzień dobry ${displayName},\n\nTwoja umowa najmu${property ? ` dla ${property}` : ""} wkrótce się kończy${endsOn ? ` (${endsOn})` : ""}. Powiadomiono zarządcę.\n\n— RIZDOM`,
      };
    case "MAINTENANCE_EMERGENCY":
      return {
        subject: `Awaria — eskalacja${ticket ? ` — ${ticket}` : ""}`,
        body: `Dzień dobry ${displayName},\n\nZgłoszenie awaryjne zostało eskalowane${ticket ? `: ${ticket}` : ""}${property ? ` (${property})` : ""}. Operacje zostały powiadomione.\n\n— RIZDOM`,
      };
    case "LANDLORD_STATEMENT_READY":
      return {
        subject: `Zestawienie gotowe${period ? ` — ${period}` : ""}`,
        body: `Dzień dobry ${displayName},\n\nTwoje zestawienie właściciela${period ? ` za ${period}` : ""} jest dostępne w portalu.\n\n— RIZDOM`,
      };
    case "LANDLORD_STATEMENT_MONTH_END":
      return {
        subject: "Przypomnienie o zestawieniu miesięcznym",
        body: `Dzień dobry ${displayName},\n\nNależy wygenerować zestawienie miesięczne właściciela${period ? ` za ${period}` : ""}. Można to zrobić w panelu operacyjnym.\n\n— RIZDOM`,
      };
    default:
      return {
        subject: str(payload, "subject", "Powiadomienie RIZDOM"),
        body: str(payload, "body", `Dzień dobry ${displayName},\n\nMasz nowe powiadomienie od RIZDOM.`),
      };
  }
}
