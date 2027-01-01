import { ImageResponse } from "next/og";
import { lessons } from "../../../lib/curriculum";
import {
  diagramDimensions,
  executionDiagrams,
} from "../../../lib/execution-diagrams";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return lessons.map((lesson) => ({ id: lesson.id }));
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const lesson = lessons.find((item) => item.id === id);
  const diagram = executionDiagrams[id];
  if (!lesson || !diagram)
    return new Response("Diagram not found", { status: 404 });

  const rowHeight = diagram.steps.length === 4 ? 133 : 183;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#0c1828",
        color: "#f2f7ff",
        padding: "28px 32px",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          color: "#75e1f5",
          fontSize: 19,
          fontWeight: 700,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#076a80",
            width: 42,
            height: 42,
            borderRadius: 10,
            fontSize: 24,
            color: "#fff",
          }}
        >
          ›_
        </div>
        <div>GO BACKEND ACADEMY</div>
        <div style={{ marginLeft: "auto", color: "#b6c9de", fontWeight: 400 }}>
          Execution trace
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: lesson.title.length > 50 ? 30 : 36,
          lineHeight: 1.14,
          fontWeight: 700,
          marginTop: 15,
          height: 88,
          alignItems: "center",
        }}
      >
        {lesson.title}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "center",
        }}
      >
        {diagram.steps.map((step, index) => (
          <div key={index} style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                height: rowHeight,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  border: "2px solid #64d9f1",
                  color: "#92edff",
                  fontSize: 28,
                  fontWeight: 700,
                  backgroundColor: "#153247",
                }}
              >
                {index + 1}
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  height: rowHeight,
                  backgroundColor: "#172b40",
                  border: "1.5px solid #34536d",
                  borderRadius: 14,
                  padding: "12px 20px",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    color: "#8fe7fa",
                    fontSize: 25,
                    fontWeight: 700,
                    lineHeight: 1.15,
                  }}
                >
                  {step.action}
                </div>
                <div
                  style={{
                    display: "flex",
                    color: "#f2f7ff",
                    fontSize: 23,
                    lineHeight: 1.25,
                  }}
                >
                  {step.state}
                </div>
              </div>
            </div>
            {index < diagram.steps.length - 1 && (
              <div
                style={{
                  display: "flex",
                  width: 54,
                  height: 25,
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 26,
                  color: "#64d9f1",
                  lineHeight: 1,
                }}
              >
                ↓
              </div>
            )}
          </div>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#263047",
          border: "1.5px solid #758ab2",
          borderRadius: 13,
          padding: "12px 17px",
          gap: 4,
          marginTop: 14,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 19,
            fontWeight: 700,
            color: "#d9e5ff",
          }}
        >
          ALTERNATIVE PATH / KEY DETAIL
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 21,
            lineHeight: 1.22,
            color: "#f5f8ff",
          }}
        >
          {diagram.alternative}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 12,
          fontSize: 17,
          color: "#b6c9de",
        }}
      >
        Illustrative execution or workflow • not a runtime recording
      </div>
    </div>,
    {
      ...diagramDimensions,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition":
          'inline; filename="' + lesson.id + '-execution.png"',
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    },
  );
}
