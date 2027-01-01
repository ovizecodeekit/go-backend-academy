import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import { lessons, phases } from "../../lib/curriculum.ts";
import {
  diagramDimensions,
  diagramUrl,
  executionDiagrams,
} from "../../lib/execution-diagrams.ts";

test("every lesson owns a valid, unique, correctly assigned execution PNG", async ({
  request,
}) => {
  test.setTimeout(90_000);
  const hashes = new Set<string>();
  for (let i = 0; i < lessons.length; i += 8) {
    await Promise.all(
      lessons.slice(i, i + 8).map(async (lesson) => {
        const url = diagramUrl(lesson.id);
        const [image, page] = await Promise.all([
          request.get(url),
          request.get("/learn/" + lesson.id),
        ]);
        expect(image.status(), lesson.id).toBe(200);
        expect(image.headers()["content-type"], lesson.id).toContain(
          "image/png",
        );
        const bytes = await image.body();
        expect(bytes.subarray(0, 8).toString("hex"), lesson.id).toBe(
          "89504e470d0a1a0a",
        );
        expect(bytes.readUInt32BE(16), lesson.id).toBe(diagramDimensions.width);
        expect(bytes.readUInt32BE(20), lesson.id).toBe(
          diagramDimensions.height,
        );
        hashes.add(createHash("sha256").update(bytes).digest("hex"));
        expect(page.status(), lesson.id).toBe(200);
        expect(await page.text(), lesson.id).toContain('src="' + url + '"');
      }),
    );
  }
  expect(hashes.size).toBe(lessons.length);
  expect((await request.get("/diagrams/not-a-lesson")).status()).toBe(404);
});

test("execution images render in all ten phases and have text equivalents", async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const phase of phases) {
    const id = phase.ids[0];
    await page.goto("/learn/" + id);
    const section = page.locator("#execution-diagram");
    await expect(
      section.getByRole("heading", { name: "Visual execution diagram" }),
    ).toBeVisible();
    const picture = section.getByRole("img");
    await picture.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        picture.evaluate(
          (img: HTMLImageElement) =>
            img.complete && img.naturalWidth === diagramDimensions.width,
        ),
      )
      .toBeTruthy();
    await section.getByText("Read diagram as text", { exact: true }).click();
    await expect(
      section.getByText(executionDiagrams[id].steps[0].state, { exact: true }),
    ).toBeVisible();
    await expect(
      section.getByRole("link", { name: "Download PNG" }),
    ).toHaveAttribute("href", diagramUrl(id));
  }
});

test("learner can read and download the cancellation diagram on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learn/job-cancel");
  const section = page.locator("#execution-diagram");
  const picture = section.getByRole("img");
  await picture.scrollIntoViewIfNeeded();
  await expect
    .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(diagramDimensions.width);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  const downloaded = page.waitForEvent("download");
  await section.getByRole("link", { name: "Download PNG" }).click();
  expect((await downloaded).suggestedFilename()).toBe(
    "job-cancel-execution.png",
  );
});
