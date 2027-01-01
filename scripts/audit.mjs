import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
const server = spawn(
  "npm",
  ["run", "start", "--", "--hostname", "127.0.0.1", "--port", "3123"],
  { stdio: "inherit", detached: true },
);
let chrome;
try {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch("http://127.0.0.1:3123");
      if (r.ok) break;
    } catch {}
    if (i === 59) throw Error("Server unavailable");
    await new Promise((r) => setTimeout(r, 500));
  }
  chrome = await launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ["--headless", "--no-sandbox", "--disable-dev-shm-usage"],
  });
  await mkdir("audit-results", { recursive: true });
  for (const [name, path] of [
    ["home", "/"],
    ["lesson", "/learn/channels"],
  ]) {
    const result = await lighthouse("http://127.0.0.1:3123" + path, {
      port: chrome.port,
      output: "json",
      logLevel: "error",
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
    });
    if (!result?.lhr) throw Error("Lighthouse failed");
    await writeFile("audit-results/" + name + ".json", result.report);
    const scores = Object.fromEntries(
      Object.entries(result.lhr.categories).map(([key, v]) => [key, v.score]),
    );
    console.log(name, JSON.stringify(scores));
    if (
      scores.performance < 0.75 ||
      scores.accessibility < 0.9 ||
      scores["best-practices"] < 0.85 ||
      scores.seo < 0.9
    )
      throw Error("Audit below baseline: " + name);
  }
} finally {
  if (chrome) await chrome.kill();
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {}
}
