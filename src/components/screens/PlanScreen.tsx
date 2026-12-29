"use client";

import { useTransition } from "react";
import Link from "next/link";
import { createRoutineAction } from "@/app/actions";

type RoutineSummary = { id: string; name: string; exerciseCount: number; setCount: number };

function summary({ exerciseCount: e, setCount: s }: RoutineSummary): string {
  if (e === 0) return "No exercises yet";
  return `${e} exercise${e === 1 ? "" : "s"} · ${s} set${s === 1 ? "" : "s"}`;
}

export function PlanScreen({ routines }: { routines: RoutineSummary[] }) {
  const [creating, startCreating] = useTransition();

  return (
    <div className="safe-top px-5 pb-10">
      <Link
        href="/"
        replace
        prefetch={true}
        className="mb-4 mt-2 inline-flex items-center gap-1.5"
      >
        <span className="text-[17px] text-accent-ink">‹</span>
        <span className="text-sm font-semibold text-accent-ink">Home</span>
      </Link>

      <h1 className="text-[27px] font-bold tracking-tight text-ink">Edit plan</h1>

      <div className="mt-5 flex flex-col gap-2">
        {routines.length === 0 && (
          <div className="py-2 text-center text-[13px] text-faint">No routines yet.</div>
        )}
        {routines.map((r) => (
          <Link
            key={r.id}
            href={`/routines/${r.id}/edit`}
            className="flex items-center gap-3 rounded-[18px] bg-surface px-[17px] py-[15px] active:bg-well"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold text-ink">{r.name}</span>
              <span className="mt-1 block text-xs font-medium text-muted">{summary(r)}</span>
            </span>
            <span className="text-base text-dim">›</span>
          </Link>
        ))}
        <button
          onClick={() => startCreating(() => createRoutineAction())}
          disabled={creating}
          className="mt-1 flex h-[52px] items-center justify-center rounded-full border-[1.5px] border-dashed border-hair active:bg-surface disabled:opacity-60"
        >
          <span className="text-[15px] font-semibold text-muted">
            {creating ? "Creating…" : "+ New routine"}
          </span>
        </button>
      </div>
    </div>
  );
}
