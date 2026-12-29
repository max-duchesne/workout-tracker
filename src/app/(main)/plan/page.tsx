import { requireUserId } from "@/lib/session";
import { listRoutines } from "@/db/queries";
import { totalSets } from "@/lib/workout";
import { PlanScreen } from "@/components/screens/PlanScreen";

export default async function PlanPage() {
  const userId = await requireUserId();
  const routines = await listRoutines(userId);

  return (
    <PlanScreen
      routines={routines.map((r) => ({
        id: r.id,
        name: r.name,
        exerciseCount: r.exercises.length,
        setCount: totalSets(r.exercises),
      }))}
    />
  );
}
