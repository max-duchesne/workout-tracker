import type { RoutineExercise, Unit } from "@/db/schema";

/** Two-char calendar tag derived from a routine name, e.g. "Lower #1" → "L1". */
export function abbrOf(name: string): string {
  const letter = (name.match(/[A-Za-z]/) || ["R"])[0].toUpperCase();
  const num = (name.match(/\d/) || [""])[0];
  return letter + num;
}

/**
 * Calendar tags for a user's routines: `abbrOf`, unless two names would share a tag.
 * Those get a second letter, the first that tells them apart: "Push day" and
 * "Pull day" → "PS" and "PL".
 */
export function routineCodes(names: string[]): Map<string, string> {
  const byTag = new Map<string, string[]>();
  for (const name of new Set(names)) {
    const tag = abbrOf(name);
    byTag.set(tag, [...(byTag.get(tag) ?? []), name]);
  }

  const codes = new Map<string, string>();
  for (const [tag, group] of byTag) {
    if (group.length === 1) {
      codes.set(group[0], tag);
      continue;
    }
    const letters = group.map((n) => n.toUpperCase().replace(/[^A-Z]/g, ""));
    const shortest = Math.min(...letters.map((l) => l.length));
    let at = 1;
    while (at < shortest && new Set(letters.map((l) => l[at])).size < group.length) at++;

    const used = new Set<string>();
    group.forEach((name, i) => {
      // No single position separates them all: take each name's first unused letter.
      const options = at < shortest ? letters[i][at] : letters[i].slice(1);
      const second = [...options].find((c) => !used.has(c)) ?? "";
      used.add(second);
      codes.set(name, tag[0] + second + tag.slice(1));
    });
  }
  return codes;
}

/** Convert a weight between units (rounded), matching the design. 1 lb = 0.4536 kg. */
export function convWeight(v: number, from: Unit, to: Unit): number {
  if (from === to) return v;
  return to === "kg" ? Math.round(v * 0.4536) : Math.round(v / 0.4536);
}

/** Total planned sets across a routine's exercises. */
export function totalSets(exercises: Pick<RoutineExercise, "sets">[]): number {
  return exercises.reduce((sum, e) => sum + e.sets, 0);
}

/** Next superset code following the last row, e.g. "A1" → "A2". */
export function nextCode(list: Pick<RoutineExercise, "code">[]): string {
  const last = list[list.length - 1];
  if (!last) return "A1";
  const letter = last.code.charAt(0);
  const n = parseInt(last.code.slice(1), 10);
  return Number.isNaN(n) ? "A1" : `${letter}${n + 1}`;
}

/** "4 × 5 · 185 lb" style scheme label for an exercise plan. */
export function schemeLabel(e: Pick<RoutineExercise, "sets" | "reps" | "weight" | "unit">): string {
  const load = e.weight === null ? "bodyweight" : `${e.weight} ${e.unit}`;
  return `${e.sets} × ${e.reps} · ${load}`;
}
