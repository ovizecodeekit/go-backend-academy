export type RecordProgress = {
  read: boolean;
  exercise: boolean;
  best: number;
  wrong: number[];
};
export type Attempt = { id: string; score: number; at: string };
export type Progress = {
  version: 1;
  current: string;
  lessons: Record<string, RecordProgress>;
  bookmarks: string[];
  capstone: boolean;
  attempts: Attempt[];
};
export const blank = (): Progress => ({
  version: 1,
  current: "go-introduction",
  lessons: {},
  bookmarks: [],
  capstone: false,
  attempts: [],
});
export const emptyRecord = (): RecordProgress => ({
  read: false,
  exercise: false,
  best: 0,
  wrong: [],
});
export const completed = (p?: RecordProgress) =>
  !!p && p.read && p.exercise && p.best >= 2;
export function parseProgress(raw: string): Progress {
  const p = JSON.parse(raw);
  if (
    !p ||
    p.version !== 1 ||
    typeof p.current !== "string" ||
    !p.lessons ||
    Array.isArray(p.lessons) ||
    typeof p.lessons !== "object" ||
    !Array.isArray(p.bookmarks) ||
    !p.bookmarks.every((x: unknown) => typeof x === "string") ||
    typeof p.capstone !== "boolean"
  )
    throw Error("Invalid progress file");
  for (const r of Object.values(p.lessons) as RecordProgress[]) {
    if (
      !r ||
      typeof r.read !== "boolean" ||
      typeof r.exercise !== "boolean" ||
      !Number.isInteger(r.best) ||
      r.best < 0 ||
      r.best > 3 ||
      !Array.isArray(r.wrong) ||
      !r.wrong.every((i) => Number.isInteger(i) && i >= 0 && i < 3)
    )
      throw Error("Invalid lesson record");
  }
  const attempts = Array.isArray(p.attempts)
    ? p.attempts
        .filter(
          (a: Attempt) =>
            a &&
            typeof a.id === "string" &&
            Number.isInteger(a.score) &&
            a.score >= 0 &&
            a.score <= 3 &&
            typeof a.at === "string",
        )
        .slice(-200)
    : [];
  return {
    version: 1,
    current: p.current,
    lessons: Object.fromEntries(
      Object.entries(p.lessons as Record<string, RecordProgress>).filter(
        ([k]) => k !== "__proto__" && k !== "constructor",
      ),
    ),
    bookmarks: p.bookmarks,
    capstone: p.capstone,
    attempts,
  };
}
export function channelAction(
  state: { queue: string[]; closed: boolean; next: number },
  action: "send" | "receive" | "close",
  capacity: number,
) {
  if (action === "close")
    return {
      state: { ...state, closed: true },
      message: state.closed
        ? "Close on closed channel would panic"
        : "Closed; buffered values retained",
    };
  if (action === "send") {
    if (state.closed)
      return { state, message: "Send on closed channel would panic" };
    if (state.queue.length >= capacity)
      return { state, message: "Send would block: buffer full" };
    return {
      state: {
        ...state,
        queue: [...state.queue, "J" + state.next],
        next: state.next + 1,
      },
      message: "Sent J" + state.next,
    };
  }
  if (!state.queue.length)
    return {
      state,
      message: state.closed
        ? 'Received "", ok=false'
        : "Receive would block: empty channel",
    };
  return {
    state: { ...state, queue: state.queue.slice(1) },
    message: "Received " + state.queue[0] + ", ok=true",
  };
}
