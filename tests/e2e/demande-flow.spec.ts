import { test, expect } from "@playwright/test";

test("visiteur arrive sur home FR et voit les apparts", async ({ page }) => {
  await page.goto("/fr");
  await expect(page.getByRole("heading", { name: /Nos appartements/i })).toBeVisible();
});

test("bascule EN affiche titre en anglais", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { name: /Our apartments/i })).toBeVisible();
});

test("admin login page accessible", async ({ page }) => {
  await page.goto("/admin/login");
  await expect(page.getByPlaceholder("Mot de passe")).toBeVisible();
});
