import test from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  completed,
  emptyRecord,
  parseProgress,
  channelAction,
} from "../lib/progress.ts";
import { lessons, phases } from "../lib/curriculum.ts";
test("completion requires study, exercise, and quiz", () => {
  assert.equal(completed(emptyRecord()), false);
  assert.equal(
    completed({ read: true, exercise: true, best: 2, wrong: [0] }),
    true,
  );
  assert.equal(
    completed({ read: true, exercise: false, best: 3, wrong: [] }),
    false,
  );
});
test("progress roundtrip and corruption", () => {
  assert.deepEqual(parseProgress(JSON.stringify(blank())), blank());
  assert.throws(() => parseProgress('{"version":2}'));
  const p = blank();
  p.lessons.a = { read: true, exercise: true, best: 4, wrong: [] };
  assert.throws(() => parseProgress(JSON.stringify(p)));
});
test("channel FIFO, full buffer, close and drain", () => {
  const a = channelAction({ queue: [], closed: false, next: 1 }, "send", 1);
  assert.deepEqual(a.state.queue, ["J1"]);
  assert.match(channelAction(a.state, "send", 1).message, /block/);
  const b = channelAction(a.state, "close", 1);
  assert.match(channelAction(b.state, "send", 1).message, /panic/);
  const c = channelAction(b.state, "receive", 1);
  assert.match(c.message, /J1, ok=true/);
  assert.match(channelAction(c.state, "receive", 1).message, /ok=false/);
});
test("all published units have unique IDs, exercises, and three valid questions", () => {
  assert.equal(phases.length, 10);
  assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length);
  assert.deepEqual(
    phases.flatMap((p) => p.ids).sort(),
    lessons.map((l) => l.id).sort(),
  );
  for (const l of lessons) {
    assert.ok(l.explanation && l.exercise && l.solution && l.code);
    assert.equal(l.quiz.length, 3);
    assert.ok(l.goal && l.flow.length >= 3 && l.mistake && l.comparison);
    assert.equal(new URL(l.reference).protocol, "https:");
    for (const q of l.quiz) {
      assert.ok(q.answer >= 0 && q.answer < q.options.length);
      assert.ok(q.prompt.trim() && q.explanation.trim(), l.id);
      assert.equal(q.options.length, 3, l.id);
      assert.equal(new Set(q.options).size, 3, l.id);
    }
  }
});
test("sixteen distinct execution models map to published lessons", async () => {
  const { scenarios } = await import("../lib/scenarios.ts");
  assert.equal(scenarios.length, 16);
  assert.equal(new Set(scenarios.map((s) => s.id)).size, 16);
  for (const s of scenarios) {
    assert.ok(lessons.some((l) => l.id === s.lesson));
    assert.ok(s.steps.length >= 4);
    assert.ok(
      s.steps.every(
        (step) => step.line && step.why && Object.keys(step.state).length > 0,
      ),
    );
  }
});
test("all roadmap topics map to unique published lessons in the correct phase", async () => {
  const { topicLessonIds } = await import("../lib/topic-map.ts");
  assert.equal(topicLessonIds.length, phases.length);
  assert.equal(
    topicLessonIds.flat().length,
    phases.reduce((n, p) => n + p.topics.length, 0),
  );
  assert.equal(
    new Set(topicLessonIds.flat()).size,
    topicLessonIds.flat().length,
  );
  for (const [i, p] of phases.entries()) {
    assert.equal(topicLessonIds[i].length, p.topics.length);
    for (const id of topicLessonIds[i])
      assert.ok(p.ids.includes(id), p.title + ": " + id);
  }
  const channelUnits = phases[2].ids.slice(
    phases[2].ids.indexOf("channels"),
    phases[2].ids.indexOf("producer-cancel") + 1,
  );
  assert.equal(channelUnits.length, 14);
});

test("every lesson has distinct deeper teaching and verification guidance", async () => {
  const { deepDives } = await import("../lib/deep-dive.ts");
  assert.deepEqual(
    Object.keys(deepDives).sort(),
    lessons.map((l) => l.id).sort(),
  );
  assert.equal(
    new Set(Object.values(deepDives).map((d) => d.walkthrough)).size,
    lessons.length,
  );
  assert.equal(
    new Set(Object.values(deepDives).map((d) => d.verification)).size,
    lessons.length,
  );
  for (const l of lessons) {
    const d = deepDives[l.id];
    assert.ok(d.walkthrough.split(/\s+/).length >= 30, l.id);
    assert.ok(d.verification.split(/\s+/).length >= 20, l.id);
    assert.notEqual(d.walkthrough, l.explanation, l.id);
  }
});

test("the displayed complete cancellation program matches the Go example", async () => {
  const { cancellationProgram } = await import("../lib/deep-dive.ts");
  const { readFileSync } = await import("node:fs");
  assert.equal(
    cancellationProgram,
    readFileSync(
      new URL("../project/bank/examples/canceljob/main.go", import.meta.url),
      "utf8",
    ),
  );
});

test("every published lesson has a unique authored execution trace", async () => {
  const { executionDiagrams, diagramUrl } =
    await import("../lib/execution-diagrams.ts");
  assert.deepEqual(
    Object.keys(executionDiagrams).sort(),
    lessons.map((l) => l.id).sort(),
  );
  assert.equal(
    new Set(Object.values(executionDiagrams).map((d) => JSON.stringify(d)))
      .size,
    lessons.length,
  );
  for (const lesson of lessons) {
    const diagram = executionDiagrams[lesson.id];
    assert.ok(
      diagram.steps.length >= 3 && diagram.steps.length <= 4,
      lesson.id,
    );
    assert.ok(diagram.alternative.length > 20, lesson.id);
    for (const step of diagram.steps) {
      assert.ok(step.action.trim() && step.state.trim(), lesson.id);
    }
    assert.equal(diagramUrl(lesson.id), "/diagrams/" + lesson.id);
  }
});
