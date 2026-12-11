import { expect, test } from "@playwright/test";

test("public site defaults to Polish and can switch to English", async ({ page }) => {
  await page.goto("http://127.0.0.1:3000/");
  await expect(page).toHaveURL(/\/pl/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Twoja nieruchomość");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your property");
});

test("landlord dashboard redirects anonymous visitors to sign-in", async ({ page }) => {
  await page.goto("http://127.0.0.1:3001/pl/dashboard");
  await expect(page).toHaveURL(/\/pl\/login/);
  await expect(page.getByRole("heading", { name: "Logowanie", exact: true })).toBeVisible();
});

test("landlord development session opens the shell and tenant role is refused", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:3001/pl/login");
  await page.getByRole("button", { name: /Właściciel/ }).click();
  await expect(page).toHaveURL(/\/pl\/dashboard/);
  await expect(page.getByRole("heading", { name: "Przegląd portfela" })).toBeVisible();
  await page.getByRole("navigation").getByRole("link", { name: "Portfel" }).click();
  await expect(page).toHaveURL(/\/pl\/portfolio/);

  await page.getByRole("button", { name: "Wyloguj się" }).click();
  await expect(page).toHaveURL(/\/pl\/login/);

  const denied = await page.request.post("http://127.0.0.1:3001/api/auth/dev-session", {
    data: { role: "TENANT", locale: "pl" },
  });
  expect(denied.status()).toBe(403);
});

test("landlord portfolio loads owned development property when database is configured", async ({
  page,
}) => {
  test.skip(!process.env.DATABASE_URL, "DATABASE_URL is required for portfolio persistence");
  await page.goto("http://127.0.0.1:3001/pl/login");
  await Promise.all([
    page.waitForURL(/\/pl\/dashboard/),
    page.getByRole("button", { name: /Właściciel/ }).click(),
  ]);
  await page.goto("http://127.0.0.1:3001/pl/portfolio");
  await expect(page.getByRole("heading", { name: "Portfel" })).toBeVisible();
  await expect(page.getByText("[DEV SEED] Mieszkanie testowe")).toBeVisible();
});

test("public listings and enquiry create a CRM lead when database is configured", async ({
  page,
}) => {
  test.skip(!process.env.DATABASE_URL, "DATABASE_URL is required for CRM persistence");
  await page.goto("http://127.0.0.1:3000/pl/properties");
  await expect(page.getByRole("heading", { name: "Nieruchomości" })).toBeVisible();
  await expect(page.getByText("[DEV SEED] Mieszkanie testowe — Warszawa")).toBeVisible();
  await page.goto("http://127.0.0.1:3000/pl/properties/dev-seed-warszawa-m1");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Mieszkanie testowe");
  await page.getByLabel("Imię i nazwisko").fill("Test Lead");
  await page.getByLabel("E-mail").fill("test.lead@example.com");
  await page.getByLabel("Wiadomość").fill("Proszę o kontakt w sprawie oglądania mieszkania.");
  await page.getByLabel("Poproś o termin oglądania").check();
  await page.getByRole("button", { name: "Wyślij zapytanie" }).click();
  await expect(page.getByRole("status")).toContainText("zapisane w CRM");
});

test("tenant portal shows seeded tenancy when database is configured", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, "DATABASE_URL is required for tenancy persistence");
  await page.goto("http://127.0.0.1:3002/pl/login");
  await Promise.all([
    page.waitForURL(/\/pl\/dashboard/),
    page.getByRole("button", { name: /Najemca/ }).click(),
  ]);
  await expect(page.getByRole("heading", { name: "Twój dom" })).toBeVisible();
  await expect(page.getByText("[DEV SEED] Mieszkanie testowe")).toBeVisible();
  await page.getByRole("navigation").getByRole("link", { name: "Dokumenty" }).click();
  await expect(page.getByText("[DEV SEED] Umowa zarządzania")).toBeVisible();
});

test("tenant rent invoice can start mock payment and confirm on the server", async ({ page }) => {
  test.skip(!process.env.DATABASE_URL, "DATABASE_URL is required for finance persistence");
  await page.goto("http://127.0.0.1:3002/pl/login");
  await Promise.all([
    page.waitForURL(/\/pl\/dashboard/),
    page.getByRole("button", { name: /Najemca/ }).click(),
  ]);
  await page.goto("http://127.0.0.1:3002/pl/rent");
  await expect(page.getByRole("heading", { name: "Czynsz" })).toBeVisible();
  await expect(page.getByText("[DEV SEED] Mieszkanie testowe")).toBeVisible();
  await page.getByRole("button", { name: "Rozpocznij płatność" }).click();
  await expect(page.getByRole("button", { name: /Potwierdź płatność mock/ })).toBeVisible();
  await page.getByRole("button", { name: /Potwierdź płatność mock/ }).click();
  await expect(page.getByText(/PAID|PARTIALLY_PAID/)).toBeVisible();
});
