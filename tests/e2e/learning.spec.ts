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
    .getByRole("link", { name: "Revision Center", exact: true })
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
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});
test("certificate is gated and downloads PDF after completion", async ({
  page,
}) => {
  await page.goto("/certificate");
  await expect(
    page.getByRole("button", { name: "Download certificate PDF" }),
  ).toBeDisabled();
  const { lessons } = await import("../../lib/curriculum.ts");
  await page.evaluate(
    (ids) =>
      localStorage.setItem(
        "gba:progress:v1",
        JSON.stringify({
          version: 1,
          current: "setup",
          lessons: Object.fromEntries(
            ids.map((id) => [
              id,
              { read: true, exercise: true, best: 3, wrong: [] },
            ]),
          ),
          bookmarks: [],
          capstone: true,
        }),
      ),
    lessons.map((l) => l.id),
  );
  await page.reload();
  await page.getByPlaceholder("Learner name").fill("Sample Learner");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download certificate PDF" }).click();
  expect((await download).suggestedFilename()).toBe(
    "go-backend-academy-certificate.pdf",
  );
});
test("transaction simulation stages, rolls back and commits", async ({
  page,
}) => {
  await page.goto("/lab");
  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  await page.getByRole("button", { name: "Begin transfer" }).click();
  await page.getByRole("button", { name: "Rollback" }).click();
  await expect(
    page.getByText("ROLLBACK: committed state unchanged"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Begin transfer" }).click();
  await page.getByRole("button", { name: "Commit", exact: true }).click();
  await expect(page.getByText("COMMIT: both balances changed")).toBeVisible();
});
test("execution model can step forward and reset", async ({ page }) => {
  await page.goto("/lab");
  await page.getByRole("button", { name: "More execution models" }).click();
  await page.getByLabel("Choose execution model").selectOption("slices");
  await expect(page.getByText("Executing step 1/4")).toBeVisible();
  await page.getByRole("button", { name: "Next step" }).click();
  await expect(page.getByText("Executing step 2/4")).toBeVisible();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByText("Executing step 1/4")).toBeVisible();
});
test("learner can resume another course without inventing prior scores", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await page.getByLabel("Jump to a lesson").selectOption("job-cancel");
  await page.getByRole("button", { name: "Open selected lesson" }).click();
  await expect(
    page.getByRole("heading", {
      name: "12A.12 — Cancellation during job processing",
    }),
  ).toBeVisible();
  await expect(page.locator(".status")).toHaveText("Lesson in progress");
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "12A.12 — Cancellation during job processing",
    }),
  ).toBeVisible();
});
test("roadmap topic links lead to the individual lessons", async ({ page }) => {
  await page.goto("/learn/phase-5");
  await page.getByText("Topics covered by this phase", { exact: true }).click();
  await page
    .getByRole("link", { name: "Prepared statements", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Prepared statements", exact: true }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Prepared statements | Go Backend Academy");
});
test("progress JSON round-trip and invalid imports preserve state", async ({
  page,
}) => {
  await page.goto("/settings");
  const fixture = {
    version: 1,
    current: "job-cancel",
    lessons: {
      "job-cancel": { read: true, exercise: true, best: 2, wrong: [1] },
    },
    bookmarks: ["job-cancel"],
    capstone: false,
    attempts: [],
  };
  page.once("dialog", (d) => d.accept());
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "progress.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
  await expect(page.getByText("Progress imported.")).toBeVisible();
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "invalid.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
  await expect(
    page.getByText("Invalid progress file; nothing changed."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  const { lessons } = await import("../../lib/curriculum.ts");
  await expect(
    page.getByText("1/" + lessons.length, { exact: true }),
  ).toBeVisible();
});
