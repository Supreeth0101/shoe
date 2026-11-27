import { expect, test } from "@playwright/test";

test("browse collections and share an ordered cross-category comparison", async ({ page, browser }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Find your next pair." })).toBeVisible();
  await page.getByRole("link", { name: "Browse all shoes" }).click();
  await expect(page.locator(".shoe-card")).toHaveCount(6);
  await page.getByLabel("Sort by").selectOption("price-asc");
  await expect(page.locator(".shoe-card").first()).toContainText("Harbor Slip-On");
  await page.getByRole("button", { name: "Compare Alder Court" }).click();
  await page.getByRole("button", { name: "Compare Meridian Runner" }).click();
  await page.getByRole("link", { name: "View comparison" }).click();
  const table = page.getByRole("table");
  await expect(table.getByRole("columnheader")).toHaveCount(3);
  await expect(table).toContainText("₹2,499");
  await expect(table).toContainText("Mesh and synthetic overlays");
  const fresh = await browser.newPage({ viewport: { width: 320, height: 740 } });
  await fresh.goto(page.url(), { waitUntil: "domcontentloaded" });
  await expect(fresh.getByRole("table")).toBeVisible();
  await expect(fresh.getByRole("columnheader").nth(1)).toContainText("Alder Court");
  expect(await fresh.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await fresh.getByRole("button", { name: "Remove Meridian Runner" }).click();
  await expect(fresh.getByRole("heading", { name: "Add one more shoe" })).toBeVisible();
  await fresh.close();
});

test("phone verification survives refresh and ends on sign-out", async ({ page }) => {
  await page.goto("/sign-in?returnTo=/shoes/alder-court");
  await page.getByLabel("Mobile number").fill(String(9000000000 + Math.floor(Math.random() * 999999999)));
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByRole("heading", { name: "Enter your code" })).toBeVisible();
  await page.reload();
  await page.getByLabel("Verification code").fill("000000");
  await page.getByRole("button", { name: "Verify code" }).click();
  await expect(page.locator("#signin-error")).toContainText("That code didn’t work");
  await page.getByLabel("Verification code").fill("123456");
  await page.getByRole("button", { name: "Verify code" }).click();
  await expect(page.getByRole("heading", { name: "Alder Court" })).toBeVisible();
  await page.getByRole("link", { name: "Account" }).click();
  await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible();
  const activity = page.getByRole("region", { name: "Recent sign-ins" });
  await expect(activity.getByRole("listitem")).toHaveCount(1);
  await page.reload();
  await expect(activity.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Find your next pair." })).toBeVisible();
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("catalog API honors category, publish order and invalid parameters", async ({ request }) => {
  const data = await request.get("/api/shoes?category=formal&size=11");
  expect(data.ok()).toBeTruthy();
  const result = await data.json();
  expect(result.items.map((item: { slug: string }) => item.slug)).toEqual(["regent-derby"]);
  expect((await request.get("/api/shoes?page=1&page=2")).status()).toBe(400);
  expect((await request.get("/api/shoes/unknown-shoe")).status()).toBe(404);
});
