"use client";

import { formatLong } from "@/lib/dates";
import { NavLink } from "@/components/NavLink";
import { Sheet } from "@/components/Sheet";

export type DaySession = {
  date: string;
  routineId: string;
  routineName: string;
  hasOverride: boolean;
};

const row =
  "flex h-[54px] items-center justify-between rounded-[18px] bg-raised px-[18px] pressed:bg-raised-press";

export function DaySheet({
  session,
  onClose,
  onMoveStart,
  onReset,
  onRemove,
}: {
  session: DaySession | null;
  onClose: () => void;
  onMoveStart: (session: DaySession) => void;
  onReset: (session: DaySession) => void;
  onRemove: (session: DaySession) => void;
}) {
  return (
    <Sheet open={!!session} onClose={onClose}>
      {session && (
        <>
          <div className="text-[21px] font-bold tracking-tight text-ink">
            {session.routineName}
          </div>
          <div className="mt-2 text-[13px] text-muted">
            {formatLong(session.date)}
            {session.hasOverride ? " · edited" : ""}
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <button className={row} onClick={() => onMoveStart(session)}>
              <span className="text-[15px] font-semibold text-ink">Move to another day</span>
              <span className="text-[15px] text-dim">›</span>
            </button>
            <NavLink className={row} href={`/schedule/${session.date}/edit`}>
              <span className="text-[15px] font-semibold text-ink">Edit this session only</span>
              <span className="text-[15px] text-dim">›</span>
            </NavLink>
            {session.hasOverride && (
              <button className={row} onClick={() => onReset(session)}>
                <span className="text-[15px] font-semibold text-ink">Reset to plan</span>
              </button>
            )}
            <NavLink className={row} href={`/routines/${session.routineId}/edit`}>
              <span className="text-[15px] font-semibold text-ink">
                Edit {session.routineName} routine
              </span>
              <span className="text-[15px] text-dim">›</span>
            </NavLink>
            <button
              className="flex h-[54px] items-center justify-center rounded-full border border-danger-line bg-surface pressed:bg-danger-soft"
              onClick={() => onRemove(session)}
            >
              <span className="text-[15px] font-semibold text-danger">Remove from schedule</span>
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
