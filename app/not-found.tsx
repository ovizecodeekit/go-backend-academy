import Link from "next/link";
export default function NotFound() {
  return (
    <main style={{ padding: "80px 24px", maxWidth: 700, margin: "auto" }}>
      <h1>Lesson not found</h1>
      <p>
        This route may have changed. Visit the curriculum to select a published
        lesson.
      </p>
      <Link href="/learn">Open curriculum</Link>
    </main>
  );
}
