import { expect, test } from "@playwright/test";

test("visitor can move from account registration to login", async ({
  page,
}) => {
  await page.goto("/daftar", { waitUntil: "domcontentloaded" });

  await expect(
    page.getByRole("heading", { name: "Daftar Akun" }),
  ).toBeVisible();
  const ticketCard = page.locator(".auth-ticket-card");
  await expect(ticketCard).toBeVisible();
  await expect(ticketCard).toHaveCSS("mask-composite", "intersect, intersect");
  await page.screenshot({
    path: "test-results/auth-ticket-card.png",
    fullPage: true,
  });
  await expect(page.getByLabel("Nama Lengkap")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();

  await page.getByRole("link", { name: "Masuk" }).first().click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Masuk" })).toBeVisible();
  await expect(page.locator("#login-password")).toBeVisible();
});
