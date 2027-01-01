import { test, expect } from "@playwright/test";
import { lessons, phases } from "../../lib/curriculum.ts";
test("every lesson and phase has a valid public route", async ({ request }) => {
  test.setTimeout(90_000);
  const routes = [
    ...lessons.map((l) => "/learn/" + l.id),
    ...phases.map((_, i) => "/learn/phase-" + (i + 1)),
  ];
  for (let start = 0; start < routes.length; start += 12) {
    await Promise.all(
      routes.slice(start, start + 12).map(async (path) => {
        const response = await request.get(path);
        expect(response.status(), path).toBe(200);
        expect(response.headers()["x-content-type-options"], path).toBe(
          "nosniff",
        );
      }),
    );
  }
  expect((await request.get("/learn/not-a-real-lesson")).status()).toBe(404);
});

test("Academy favicon is declared and loads as SVG", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const href = await page
    .locator('link[rel="icon"]')
    .first()
    .getAttribute("href");
  expect(href).toBeTruthy();
  const icon = await request.get(href!);
  expect(icon.status()).toBe(200);
  expect(icon.headers()["content-type"]).toContain("image/svg+xml");
  expect(await icon.text()).toContain("#076a80");
});

test("deeper explanations and practice criteria render across all phases", async ({
  page,
}) => {
  const { deepDives } = await import("../../lib/deep-dive.ts");
  for (const phase of phases) {
    const id = phase.ids[0];
    await page.goto("/learn/" + id);
    await expect(
      page.getByRole("heading", {
        name: "Worked example and deeper explanation",
      }),
    ).toBeVisible();
    await expect(
      page.getByText(deepDives[id].walkthrough, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Verify your understanding" }),
    ).toBeVisible();
    await expect(
      page.getByText(deepDives[id].verification, { exact: true }),
    ).toBeVisible();
  }
});
