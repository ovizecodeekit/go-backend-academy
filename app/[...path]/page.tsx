import Academy from "../../components/Academy";
import { lessons, phases } from "../../lib/curriculum";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
const staticPages = [
  "dashboard",
  "learn",
  "lab",
  "project",
  "revision",
  "cheatsheet",
  "certificate",
  "settings",
  "about",
];
export function generateStaticParams() {
  return [
    ...staticPages.map((p) => ({ path: [p] })),
    ...phases.map((_, i) => ({ path: ["learn", "phase-" + (i + 1)] })),
    ...lessons.map((l) => ({ path: ["learn", l.id] })),
  ];
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string[] }>;
}): Promise<Metadata> {
  const { path } = await params;
  const lesson =
    path[0] === "learn" ? lessons.find((l) => l.id === path.at(-1)) : undefined;
  const phase =
    path[0] === "learn" && path[1]?.startsWith("phase-")
      ? phases[Number(path[1].slice(6)) - 1]
      : undefined;
  const title =
    lesson?.title ||
    phase?.title ||
    path[0].replace(/^./, (c) => c.toUpperCase());
  return {
    title: title + " | Go Backend Academy",
    description:
      lesson?.goal ||
      "Learn Go backend engineering with practical lessons and interactive simulations.",
    alternates: { canonical: "/" + path.join("/") },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  if (!generateStaticParams().some((p) => p.path.join("/") === path.join("/")))
    notFound();
  return <Academy initialPath={path.join("/")} />;
}
