// Pure visual mapping for a calendar day cell, mirroring the design.

export type DayKind = "log" | "plan" | null;

export type DayInfo = {
  kind: DayKind;
  abbr: string;
  hasOverride?: boolean;
};

export type DayColors = {
  bg: string;
  fg: string;
  tag: string;
  tagColor: string;
  dot: string;
  ring: string;
};

export function dayColors(
  info: DayInfo | undefined,
  isToday: boolean,
  picking: boolean,
): DayColors {
  const done = info?.kind === "log";
  const sched = info?.kind === "plan";
  return {
    bg: done
      ? "var(--color-done-soft)"
      : sched
        ? "var(--color-tan-soft)"
        : picking
          ? "var(--color-well)"
          : "transparent",
    fg: done ? "var(--color-accent-ink)" : "var(--color-ink2)",
    tag: info?.abbr ?? "",
    tagColor: done ? "var(--color-accent-ink)" : "var(--color-tan-ink)",
    dot: isToday ? "var(--color-ink)" : "transparent",
    ring:
      picking && !sched && !done ? "inset 0 0 0 1px var(--color-accent-line)" : "none",
  };
}
