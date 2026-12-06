import { db, type Activity, type Revision } from "@/lib/db/database";
import { activityChanges } from "./activity-changes";
import { toPortable, type Plan, type PortablePlan, type LocalPlanContent } from "@/lib/schema/plan";
import type { LocalAssignments } from "@/lib/schema/task-assignment";
import type { Editorial } from "@/lib/schema/editorial";
import { canonicalAssignments, validateAssignmentPeople, assignmentEvents } from "@/features/activists/task-assignments";
import { canonicalEditorial } from "@/features/editorial/metadata";
import { invalidateEditedReviews, reviewEvents, withoutReviews } from "@/features/editorial/review";
import { stageEvents } from "@/features/editorial/stages";
export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export function newPlan(data?: PortablePlan): Plan {
  const date = now();
  return {
    schemaVersion: 1,
    title: "Новый контент-план",
    blocks: [],
    tasks: {},
    ...data,
    id: uid(),
    createdAt: date,
    updatedAt: date,
    version: 1,
  };
}
export function event(planId: string, type: string, message: string): Activity {
  return { id: uid(), planId, type, message, createdAt: now() };
}
function revision(plan: Plan, title: string): Revision {
  return {
    id: uid(),
    planId: plan.id,
    createdAt: now(),
    title,
    snapshot: structuredClone(plan),
  };
}
export async function createPlan(data?: PortablePlan, type = "PLAN_CREATED", assignments?: LocalAssignments, editorial?: Editorial) {
  const plan = newPlan(data ? toPortable(data) : undefined);
  if (assignments) plan.assignments = canonicalAssignments({ ...plan, assignments });
  if (editorial) plan.editorial = canonicalEditorial({ ...plan, editorial });
  await db.transaction("rw", db.plans, db.activity, db.settings, async () => {
    await validateAssignmentPeople(plan.assignments);
    await db.plans.add(plan);
    await db.activity.add(
      event(
        plan.id,
        type,
        type === "PLAN_IMPORTED" ? "План импортирован" : "План создан",
      ),
    );
  });
  return plan;
}
export async function savePlan(plan: Plan): Promise<Plan> {
  const portable = toPortable(plan);
  return db.transaction("rw", db.plans, db.activity, db.settings, async () => {
    const previous = await db.plans.get(plan.id);
    if (!previous) throw new Error("План удалён. Экспортируйте текущую копию.");
    if (previous.version !== plan.version)
      throw new Error(
        "План изменён в другой вкладке. Экспортируйте текущую копию и перезагрузите страницу.",
      );
    const draft = invalidateEditedReviews(previous, plan);
    const saved = {
      ...draft,
      ...portable,
      version: plan.version + 1,
      updatedAt: now(),
      assignments: canonicalAssignments({ ...plan, ...portable }),
      editorial: canonicalEditorial({ ...draft, ...portable }),
    };
    await validateAssignmentPeople(saved.assignments);
    const events = [
      ...activityChanges(toPortable(previous), portable),
      ...assignmentEvents(previous, saved),
      ...stageEvents(previous, saved),
      ...reviewEvents(previous, saved),
    ].map(
      ({ type, message, metadata }) => ({
        ...event(plan.id, type, message),
        metadata: metadata?.taskId && typeof metadata.taskId === "string" && type !== "TASK_PEOPLE_CHANGED" ? { ...metadata, identityVersion: 1, personIds: (saved.assignments?.[metadata.taskId] ?? previous.assignments?.[metadata.taskId])?.people.map(p => p.personId) ?? [] } : metadata,
      }),
    );
    await db.plans.put(saved);
    if (events.length) await db.activity.bulkAdd(events);
    return saved;
  });
}
export async function saveRevision(plan: Plan, title = "Сохранённая версия") {
  const item = revision(plan, title);
  await db.revisions.add(item);
  return item;
}
export async function replacePlan(
  plan: Plan,
  data: LocalPlanContent,
  type: "PLAN_IMPORTED" | "PLAN_RESTORED",
) {
  const portable = toPortable(data);
  return db.transaction("rw", db.plans, db.revisions, db.activity, db.settings, async () => {
    const current = await db.plans.get(plan.id);
    if (!current || current.version !== plan.version)
      throw new Error("План изменился. Перезагрузите страницу перед заменой.");
    await db.revisions.add(
      revision(
        current,
        type === "PLAN_IMPORTED" ? "До импорта" : "До восстановления",
      ),
    );
    const next = {
      ...current,
      ...portable,
      version: current.version + 1,
      updatedAt: now(),
      assignments: type === "PLAN_RESTORED" ? canonicalAssignments(data) : undefined,
      editorial: type === "PLAN_RESTORED" ? canonicalEditorial(data) : undefined,
    };
    await validateAssignmentPeople(next.assignments);
    await db.plans.put(next);
    await db.activity.add(
      event(
        plan.id,
        type,
        type === "PLAN_IMPORTED"
          ? "Применён JSON-импорт"
          : "Восстановлена версия",
      ),
    );
    const taskEvents = [
      ...assignmentEvents(current, next),
      ...stageEvents(current, next),
      ...reviewEvents(current, next),
    ].map(change => ({ ...event(plan.id, change.type, change.message), metadata: change.metadata }));
    if (taskEvents.length) await db.activity.bulkAdd(taskEvents);
    return next;
  });
}
export async function deletePlan(id: string) {
  await db.transaction("rw", db.plans, db.activity, db.revisions, async () => {
    await db.plans.delete(id);
    await db.activity.where({ planId: id }).delete();
    await db.revisions.where({ planId: id }).delete();
  });
}
export async function duplicatePlan(plan: Plan) {
  return createPlan({ ...toPortable(plan), title: `${plan.title} — копия` }, "PLAN_CREATED", canonicalAssignments(plan), withoutReviews(plan.editorial));
}
