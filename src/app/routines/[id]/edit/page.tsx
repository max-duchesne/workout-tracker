import { notFound } from "next/navigation";
import { requireUserId } from "@/lib/session";
import { countUpcoming, getRoutine } from "@/db/queries";
import { todayKey } from "@/lib/dates";
import { RoutineEditor } from "@/components/screens/RoutineEditor";

export default async function EditRoutinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await requireUserId();
  const [routine, upcoming] = await Promise.all([
    getRoutine(userId, id),
    countUpcoming(userId, id, todayKey()),
  ]);
  if (!routine) notFound();

  return (
    <RoutineEditor
      mode="routine"
      routineId={routine.id}
      editableName
      initialName={routine.name}
      initialExercises={routine.exercises}
      upcoming={upcoming}
    />
  );
}
