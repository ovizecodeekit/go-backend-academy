import {
  diagramDimensions,
  diagramUrl,
  executionDiagrams,
} from "../lib/execution-diagrams";
import type { Lesson } from "../lib/curriculum";

export default function ExecutionDiagram({ lesson }: { lesson: Lesson }) {
  const diagram = executionDiagrams[lesson.id];
  const url = diagramUrl(lesson.id);

  return (
    <figure className="execution-diagram">
      <a
        className="diagram-preview"
        href={url}
        target="_blank"
        rel="noreferrer"
        aria-label={"Open full-size execution image for " + lesson.title}
      >
        {/* Generated PNG, already rendered at the intended resolution. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="diagram-image"
          src={url}
          width={diagramDimensions.width}
          height={diagramDimensions.height}
          loading="lazy"
          decoding="async"
          alt={
            "Step-by-step execution diagram for " +
            lesson.title +
            ". A text equivalent follows."
          }
        />
      </a>
      <figcaption className="diagram-caption">
        <span>
          Illustrated execution or workflow, not a recording of live Go
          execution.
        </span>
        <a href={url} download={lesson.id + "-execution.png"}>
          Download PNG
        </a>
      </figcaption>
      <details className="diagram-transcript">
        <summary>Read diagram as text</summary>
        <ol>
          {diagram.steps.map((step, i) => (
            <li key={i}>
              <strong>{step.action}</strong>
              <span>{step.state}</span>
            </li>
          ))}
        </ol>
        <p>
          <strong>Alternative path / key detail:</strong> {diagram.alternative}
        </p>
      </details>
    </figure>
  );
}
