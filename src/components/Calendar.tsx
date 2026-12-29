"use client";

import { dayColors, type DayInfo } from "@/lib/calendar";
import { DOW1, type MonthGridCell } from "@/lib/dates";

export function Calendar({
  cells,
  activity,
  today,
  picking = false,
  onDayTap,
  cellHeight = 46,
}: {
  cells: MonthGridCell[];
  activity: Record<string, DayInfo>;
  today: string;
  picking?: boolean;
  onDayTap: (key: string) => void;
  cellHeight?: number;
}) {
  return (
    <div>
      <div className="mb-1.5 grid grid-cols-7 gap-1">
        {DOW1.map((d, i) => (
          <div
            key={i}
            className="py-1 text-center text-[10px] font-semibold text-faint"
          >
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((c, i) => {
          if (!c) return <div key={i} style={{ height: cellHeight }} />;
          const info = activity[c.key];
          const col = dayColors(info, c.key === today, picking);
          return (
            <button
              key={i}
              data-day={c.key}
              onClick={() => onDayTap(c.key)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-[13px] ${info ? "pressed:brightness-150" : "pressed:bg-raised-press!"}`}
              style={{
                height: cellHeight,
                background: col.bg,
                boxShadow: col.ring,
              }}
            >
              <span
                className="text-[13px] font-semibold tabular-nums"
                style={{ color: col.fg }}
              >
                {c.day}
              </span>
              <span
                className="text-[9px] font-bold tracking-wide"
                style={{ color: col.tagColor }}
              >
                {col.tag}
              </span>
              <span
                className="h-[7px] w-[7px] rounded-full"
                style={{ background: col.dot }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
