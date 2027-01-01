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
