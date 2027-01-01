import { test, expect } from "@playwright/test";
test("lesson completion persists and mistakes can be reviewed", async ({
  page,
}) => {
  await page.goto("/learn/channels");
  await expect(
    page.getByRole("heading", { name: "12A.1 — Channel fundamentals" }),
  ).toBeVisible();
  await page.getByLabel("I compared my solution").check();
  await page.getByLabel("Mark lesson as studied").check();
  await page.getByRole("button", { name: "B. <-ch", exact: true }).click();
  await page.getByRole("button", { name: "Submit answer" }).click();
  await page.getByRole("button", { name: "Next question" }).click();
  await page.getByRole("button", { name: "A. Ready receiver" }).click();
  await page.getByRole("button", { name: "Submit answer" }).click();
  await page.getByRole("button", { name: "Next question" }).click();
  await page.getByRole("button", { name: "A. chan<- string" }).click();
  await page.getByRole("button", { name: "Submit answer" }).click();
  await page.getByRole("button", { name: "Finish quiz" }).click();
  await expect(page.getByText("2/3 correct · Passed")).toBeVisible();
  await expect(page.locator(".status")).toHaveText("Completed");
  await page.reload();
  await expect(page.locator(".status")).toHaveText("Completed");
  await page
    .getByRole("button", { name: "Revision Center", exact: true })
    .click();
  await expect(page.getByText("Receive-only type?")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retake quiz" })).toBeVisible();
});
test("channel simulation models full and drained buffers", async ({ page }) => {
  await page.goto("/lab");
  await page.getByLabel("Capacity").selectOption("1");
  await page.getByRole("button", { name: "Send job" }).click();
  await page.getByRole("button", { name: "Send job" }).click();
  await expect(page.getByText("Send would block: buffer full")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Receive", exact: true }).click();
  await page.getByRole("button", { name: "Receive", exact: true }).click();
  await expect(page.getByText('Received "", ok=false')).toBeVisible();
});
test("mobile navigation, search and theme persistence", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Color theme").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Search lessons").fill("cancellation during job");
  await page
    .getByRole("button", {
      name: "12A.12 — Cancellation during job processing",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "12A.12 — Cancellation during job processing",
    }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Toggle navigation").click();
  await page.getByRole("button", { name: "Dashboard", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});
