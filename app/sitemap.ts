import type { MetadataRoute } from "next";
import { lessons, phases } from "../lib/curriculum";
const base = "https://go-backend-academy-three.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "",
    "learn",
    "lab",
    "project",
    "cheatsheet",
    "about",
    ...phases.map((_, i) => "learn/phase-" + (i + 1)),
    ...lessons.map((l) => "learn/" + l.id),
  ].map((path) => ({ url: base + "/" + path }));
}
