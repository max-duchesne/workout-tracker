"use client";

import { startTransition, useOptimistic, useState } from "react";
import { useRouter } from "next/navigation";
import type { LogDetail, NextWorkout, ScheduleEntry } from "@/db/queries";
import type { DayInfo } from "@/lib/calendar";
import {
  addDaysKey,
  diffDays,
  formatLong,
  formatShort,
  monthGridFromOffset,
  parseKey,
  weeksFromToday,
} from "@/lib/dates";
import { totalSets } from "@/lib/workout";
import { Calendar } from "@/components/Calendar";
import { Sheet } from "@/components/Sheet";
import { DaySheet, type DaySession } from "@/components/DaySheet";
import { DoneSheet } from "@/components/DoneSheet";
import { useSwipeToClose } from "@/components/useSwipeToClose";
import { NavLink } from "@/components/NavLink";
import {
  addScheduledAction,
  moveScheduledAction,
  removeScheduledAction,
  resetSessionAction,
} from "@/app/actions";

const SECTION = "text-[13px] font-semibold tracking-[0.1em] text-faint";
const DAY_TAKEN = "That day already has a session";
const SAVE_FAILED = "Couldn’t save. Try again.";

type RoutineRef = { id: string; name: string; code: string };
type PlannedDay = ScheduleEntry & { code: string };
type Pending = { routineId: string; routineName: string; fromDate: string };

export function HomeScreen({
  today,
  todayLong,
  next,
  routines,
  schedule: savedSchedule,
  logs,
  recentLogs,
}: {
  today: string;
  todayLong: string;
  next: NextWorkout | null;
  routines: RoutineRef[];
  schedule: PlannedDay[];
  logs: Array<{ date: string; routineName: string; code: string }>;
  recentLogs: LogDetail[];
}) {
  const router = useRouter();
  const [schedule, showNow] = useOptimistic(
    savedSchedule,
    (days, update: (days: PlannedDay[]) => PlannedDay[]) => update(days),
  );
  const [expanded, setExpanded] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [fullOpen, setFullOpen] = useState(false);
  const {
    sheetRef: fullRef,
    backdropRef: fullBackdropRef,
    dragProps: fullDragProps,
  } = useSwipeToClose(() => setFullOpen(false));
  const [offset, setOffset] = useState(0);
  const [pending, setPending] = useState<Pending | null>(null);
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [addDate, setAddDate] = useState<string | null>(null);
  const [doneDate, setDoneDate] = useState<string | null>(null);
  const [olderLogs, setOlderLogs] = useState<Record<string, LogDetail>>({});
  const [failedDate, setFailedDate] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const scheduleByDate = new Map(schedule.map((s) => [s.date, s]));
  const logByDate = new Map(logs.map((l) => [l.date, l]));
  const activity: Record<string, DayInfo> = {};
  for (const s of schedule)
    activity[s.date] = { kind: "plan", abbr: s.code, hasOverride: s.hasOverride };
  for (const l of logs) activity[l.date] = { kind: "log", abbr: l.code };

  const manyRoutines = routines.length > 6; // more than fits: the list scrolls
  const detailOf = (key: string) => recentLogs.find((l) => l.date === key) ?? olderLogs[key];

  const weekCells = weeksFromToday(2, today).map((k) => ({ key: k, day: parseKey(k).d }));
  const grid = monthGridFromOffset(offset, today);

  const diff = next ? diffDays(next.date, today) : 0;
  const whenLabel = !next
    ? "REST"
    : diff === 0
      ? "TODAY"
      : diff === 1
        ? "TOMORROW"
        : formatShort(next.date).toUpperCase();
  const setCount = next ? totalSets(next.exercises) : 0;
  const preview = next ? (expanded ? next.exercises : next.exercises.slice(0, 3)) : [];
  const startCta = next
    ? `Start ${next.routineName}`
    : routines.length > 0
      ? "Add workout"
      : "Create a routine";

  function onStart() {
    if (next) return setStartOpen(true);
    if (routines.length === 0) return router.push("/plan");
    let free = today;
    while (activity[free]) free = addDaysKey(free, 1);
    setAddDate(free);
  }

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  /** Show a change on the calendar right away, then save it. If that fails, it reverts. */
  function change(
    update: (days: PlannedDay[]) => PlannedDay[],
    save: () => Promise<{ ok: boolean } | void>,
    message?: string,
  ) {
    startTransition(async () => {
      showNow(update);
      try {
        const res = await save();
        if (res && !res.ok) flash(DAY_TAKEN);
        else if (message) flash(message);
      } catch {
        flash(SAVE_FAILED);
      }
    });
  }

  function place(key: string) {
    if (!pending) return;
    const { fromDate, routineName } = pending;
    if (activity[key]) return flash(DAY_TAKEN);
    setPending(null);
    change(
      (days) => days.map((d) => (d.date === fromDate ? { ...d, date: key } : d)),
      () => moveScheduledAction(fromDate, key),
      `${routineName} → ${formatLong(key)}`,
    );
  }

  function add(routine: RoutineRef, key: string) {
    setAddDate(null);
    change(
      (days) => [
        ...days,
        {
          date: key,
          routineId: routine.id,
          routineName: routine.name,
          code: routine.code,
          hasOverride: false,
        },
      ],
      () => addScheduledAction(routine.id, key),
      `${routine.name} → ${formatLong(key)}`,
    );
  }

  function reset({ date, routineName }: DaySession) {
    setSheetDate(null);
    change(
      (days) => days.map((d) => (d.date === date ? { ...d, hasOverride: false } : d)),
      () => resetSessionAction(date),
      `${routineName} reset to plan`,
    );
  }

  function remove({ date }: DaySession) {
    setSheetDate(null);
    change(
      (days) => days.filter((d) => d.date !== date),
      () => removeScheduledAction(date),
    );
  }

  async function loadOlderLog(key: string) {
    setFailedDate(null);
    try {
      const res = await fetch(`/api/logs/${key}`);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const detail: LogDetail = await res.json();
      setOlderLogs((prev) => ({ ...prev, [key]: detail }));
    } catch {
      setFailedDate(key);
    }
  }

  function onDayTap(key: string) {
    if (pending) return place(key);
    if (logByDate.has(key)) {
      setDoneDate(key);
      if (!detailOf(key)) void loadOlderLog(key);
      return;
    }
    if (scheduleByDate.has(key)) return setSheetDate(key);
    if (key >= today) setAddDate(key); // past days can't be planned
  }

  function onMoveStart(session: DaySession) {
    setPending({ routineId: session.routineId, routineName: session.routineName, fromDate: session.date });
    setSheetDate(null);
  }

  return (
    <div className="safe-top flex min-h-dvh flex-col justify-between gap-3 px-5 pb-[max(calc(env(safe-area-inset-bottom)+8px),22px)]">
      <div className="pt-2">
        <div className={SECTION}>TODAY</div>
        <div className="mt-2 text-[26px] font-bold leading-tight tracking-tight text-ink">
          {todayLong}
        </div>
      </div>

      <div>
        <div className={`${SECTION} mb-2.5`}>NEXT WORKOUT</div>
        <div className="rounded-3xl bg-surface p-[18px]">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-tan-soft px-[9px] py-1.5 text-[10px] font-bold tracking-wider text-tan-ink">
              {whenLabel}
            </span>
            {next && (
              <span className="text-xs font-medium text-muted">
                {next.exercises.length} exercises · {setCount} sets
              </span>
            )}
          </div>
          <div className="my-3 text-[22px] font-bold leading-tight tracking-tight text-ink">
            {next ? next.routineName : "Nothing scheduled"}
          </div>

          {next && (
            <>
              <div className="flex flex-col gap-2">
                {preview.map((e, i) => (
                  <div key={i} className="flex items-baseline gap-2.5">
                    <span className="w-[17px] flex-none text-[10px] font-bold text-faint">{e.code}</span>
                    <span className="flex-1 text-sm font-medium text-ink2">{e.name}</span>
                    <span className="text-xs font-medium tabular-nums text-muted">
                      {e.sets} × {e.reps}
                    </span>
                  </div>
                ))}
              </div>
              {next.exercises.length > 0 && (
                <button
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-4 flex w-full items-center justify-between border-t border-line pt-3 pressed:opacity-50"
                >
                  <span className="text-[13.5px] font-semibold text-accent-ink">
                    {expanded
                      ? "Show less"
                      : next.exercises.length > 3
                        ? `Show all ${next.exercises.length} exercises`
                        : "Show details"}
                  </span>
                  <span className="text-[13px] text-accent-ink">{expanded ? "⌃" : "⌄"}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {pending && (
        <div className="flex items-center gap-3 rounded-2xl bg-accent-soft px-[15px] py-[13px]">
          <span className="flex-1 text-[13px] font-medium leading-snug text-accent-ink">
            Tap a day to move {pending.routineName}
          </span>
          <button
            onClick={() => setPending(null)}
            className="flex-none text-[13px] font-semibold text-accent-ink underline pressed:opacity-50"
          >
            Cancel
          </button>
        </div>
      )}

      <div>
        <div className="mb-2.5 flex h-[30px] items-center justify-between">
          <div className={SECTION}>UPCOMING WORKOUTS</div>
          {/* `after` widens the tap area without making the button look bigger. */}
          <NavLink
            href="/plan"
            aria-label="Edit plan"
            className="relative flex h-[30px] items-center rounded-full bg-raised px-3.5 text-[13px] font-semibold text-ink2 after:absolute after:-inset-x-2 after:-inset-y-[7px] pressed:bg-raised-press"
          >
            Edit
          </NavLink>
        </div>
        <div className="rounded-3xl bg-surface px-3 pb-3 pt-3.5">
          <Calendar
            cells={weekCells}
            activity={activity}
            today={today}
            cellHeight={56}
            picking={!!pending}
            onDayTap={onDayTap}
          />
          <button
            onClick={() => {
              setOffset(0);
              setFullOpen(true);
            }}
            className="mt-3 flex w-full items-center justify-between border-t border-line pt-3 pressed:opacity-50"
          >
            <span className="text-sm font-semibold text-accent-ink">See full schedule</span>
            <span className="text-[15px] text-accent-ink">›</span>
          </button>
        </div>
      </div>

      <button
        onClick={onStart}
        className="flex h-[60px] flex-none items-center justify-center rounded-full bg-accent text-[17px] font-semibold tracking-tight text-white shadow-[0_10px_22px_-12px_rgba(47,125,87,.75)] pressed:brightness-[.85]"
      >
        {startCta}
      </button>

      {/* Start confirm sheet */}
      <Sheet open={startOpen} onClose={() => setStartOpen(false)}>
        <div className="text-center text-[21px] font-bold tracking-tight text-ink">
          Start {next?.routineName}?
        </div>
        <div className="mt-2 text-center text-sm font-medium text-muted">
          {next?.exercises.length} exercises · {setCount} sets
        </div>
        <div className="mt-6 flex flex-col gap-2.5">
          <NavLink
            href={next ? `/workout/${next.date}` : "/"}
            className="flex h-14 items-center justify-center rounded-full bg-accent text-[17px] font-semibold text-white pressed:brightness-[.85]"
          >
            {startCta}
          </NavLink>
          <button
            onClick={() => setStartOpen(false)}
            className="flex h-[52px] items-center justify-center rounded-full bg-raised text-base font-semibold text-ink2 pressed:bg-raised-press"
          >
            Cancel
          </button>
        </div>
      </Sheet>

      {/* Full schedule popup */}
      {fullOpen && (
        <>
          <div
            ref={fullBackdropRef}
            onClick={() => setFullOpen(false)}
            className="touch-none fixed inset-0 z-30 bg-black/60"
            style={{ animation: "fadeIn .18s ease" }}
          />
          <div
            ref={fullRef}
            {...fullDragProps}
            className="safe-bottom touch-none select-none fixed inset-x-0 bottom-0 z-40 rounded-t-[28px] bg-surface px-[18px] pb-6 pt-5 shadow-[0_-20px_50px_-20px_rgba(0,0,0,.7)]"
            style={{ animation: "sheetIn .28s cubic-bezier(.32,.72,0,1)" }}
          >
            <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-thumb" />
            <div className="mb-3.5 flex items-center justify-between">
              <button
                onClick={() => setOffset((o) => o - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-raised text-base text-ink2 pressed:bg-raised-press"
              >
                ‹
              </button>
              <span className="text-[17px] font-bold tracking-tight text-ink">{grid.label}</span>
              <button
                onClick={() => setOffset((o) => o + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-raised text-base text-ink2 pressed:bg-raised-press"
              >
                ›
              </button>
            </div>
            {pending && (
              <div className="mb-3 flex items-center gap-3 rounded-2xl bg-accent-soft px-[14px] py-[11px]">
                <span className="flex-1 text-[12.5px] font-medium leading-snug text-accent-ink">
                  Tap a day to move {pending.routineName}
                </span>
                <button
                  onClick={() => setPending(null)}
                  className="flex-none text-[12.5px] font-semibold text-accent-ink underline pressed:opacity-50"
                >
                  Cancel
                </button>
              </div>
            )}
            <Calendar
              cells={grid.cells}
              activity={activity}
              today={today}
              picking={!!pending}
              onDayTap={onDayTap}
            />
            <button
              onClick={() => setFullOpen(false)}
              className="mt-4 flex h-[52px] w-full items-center justify-center rounded-full bg-raised text-base font-semibold text-ink2 pressed:bg-raised-press"
            >
              Done
            </button>
          </div>
        </>
      )}

      <DaySheet
        session={sheetDate ? (scheduleByDate.get(sheetDate) as DaySession) : null}
        onClose={() => setSheetDate(null)}
        onMoveStart={onMoveStart}
        onReset={reset}
        onRemove={remove}
      />

      {/* Add sheet: pick a routine for the tapped day */}
      <Sheet open={!!addDate} onClose={() => setAddDate(null)}>
        {addDate && (
          <>
            <div className="text-[21px] font-bold tracking-tight text-ink">Add workout</div>
            <div className="mt-2 text-[13px] text-muted">{formatLong(addDate)}</div>
            <div
              data-sheet-scroll={manyRoutines || undefined}
              className={`mt-5 flex flex-col gap-2 ${manyRoutines ? "max-h-[50dvh] touch-pan-y overflow-y-auto overscroll-contain" : ""}`}
            >
              {routines.map((r) => (
                <button
                  key={r.id}
                  onClick={() => add(r, addDate)}
                  className="flex h-[54px] flex-none items-center rounded-[18px] bg-raised px-[18px] text-left text-[15px] font-semibold text-ink pressed:bg-raised-press"
                >
                  <span className="truncate">{r.name}</span>
                </button>
              ))}
              {routines.length === 0 && (
                <NavLink
                  href="/plan"
                  className="flex h-[54px] flex-none items-center justify-between rounded-[18px] bg-raised px-[18px] text-[15px] font-semibold text-ink pressed:bg-raised-press"
                >
                  Create a routine first
                  <span className="text-dim">›</span>
                </NavLink>
              )}
            </div>
          </>
        )}
      </Sheet>

      <DoneSheet
        log={doneDate ? (logByDate.get(doneDate) ?? null) : null}
        detail={doneDate ? detailOf(doneDate) : undefined}
        failed={failedDate !== null && failedDate === doneDate}
        onRetry={() => doneDate && loadOlderLog(doneDate)}
        onClose={() => setDoneDate(null)}
      />

      {toast && (
        <div
          className="fixed inset-x-4 bottom-[110px] z-[60] flex items-center gap-3 rounded-[17px] bg-raised px-[18px] py-[15px] shadow-[0_0_0_1px_var(--color-hair),0_16px_34px_-14px_rgba(0,0,0,.8)]"
          style={{ animation: "toastIn .22s ease" }}
        >
          <div className="h-[7px] w-[7px] flex-none rounded-full bg-[#5FCB92]" />
          <span className="flex-1 text-sm font-medium text-ink">{toast}</span>
        </div>
      )}
    </div>
  );
}
