import type { Plan } from "@/lib/schema/plan";
import type { Task } from "@/lib/schema/task";
import { taskSchema } from "@/lib/schema/task";
import { productionStages, stageLabels, type ProductionStage } from "@/lib/schema/editorial";
import type { Person } from "@/lib/schema/person";
import { confirmedAssignment, makeAssignment, setTaskAssignment } from "@/features/activists/task-assignments";
import { taskEditorial } from "@/features/editorial/metadata";
import { moveTaskToStage, productionStage } from "@/features/editorial/stages";
import { deadlineInfo, normalizeSearch, tasksInPlan, unfinished } from "@/features/plans/productivity";

type EditableStage = Exclude<ProductionStage, "published">;
type Change =
  | { kind: "create"; title: string }
  | { kind: "deadline"; taskId: string; date: string }
  | { kind: "assign"; taskId: string; personId: string; personVersion: number }
  | { kind: "stage"; taskId: string; stage: EditableStage };

export type Proposal = {
  planId: string; version: number; title: string; change: Change;
  field: string; before: string; after: string;
};

type Result = {
  message: string;
  tasks?: Task[];
  workload?: { id: string; name: string; count: number }[];
  proposal?: Proposal;
};

const quoted = '(?:«([^»]+)»|"([^"]+)")';
const createPattern = new RegExp('^(?:создай задачу|create task) ' + quoted + '$', 'iu');
const deadlinePattern = new RegExp('^(?:дедлайн|deadline) ' + quoted + ' (?:на )?(\\d{4}-\\d{2}-\\d{2})$', 'iu');
const movePattern = new RegExp('^(?:перемести|move) ' + quoted + ' (?:в |to )?(.+)$', 'iu');
const assignPattern = new RegExp('^(?:назначь|assign) ' + quoted + ' (?:исполнителю |to )?' + quoted + '$', 'iu');
const editStages = productionStages.filter((stage) => stage !== "published");

function sorted(tasks: Task[]) {
  return tasks.sort((a, b) =>
    (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999") ||
    a.title.localeCompare(b.title, "ru"));
}

function findTask(tasks: Task[], name: string) {
  const query = normalizeSearch(name);
  const exact = tasks.filter((task) => normalizeSearch(task.title) === query);
  if (exact.length || !query) return exact;
  return tasks.filter((task) => normalizeSearch(task.title).includes(query));
}

export function runCommand(plan: Plan, input: string, today: string, people: Person[] = []): Result {
  const command = input.trim();
  const intent = normalizeSearch(command).replace(/[?!.]+$/u, "");
  const tasks = tasksInPlan(plan);
  const active = tasks.filter(unfinished);
  const overdue = active.filter((task) => deadlineInfo(task, today).kind === "overdue");
  const upcoming = active.filter((task) => {
    const days = deadlineInfo(task, today).days;
    return days !== undefined && days >= 0 && days <= 7;
  });
  const review = active.filter((task) => task.status === "review");

  if (/^(сводка|summary|обзор|что требует внимания)$/u.test(intent)) {
    const attention = [...new Set([...overdue, ...upcoming, ...review])];
    return { message: `Открыто: ${active.length} · Просрочено: ${overdue.length} · Дедлайн в ближайшие 7 дней: ${upcoming.length} · На проверке: ${review.length}.`, tasks: sorted(attention) };
  }
  if (/^(что просрочено|просроченные задачи|просрочено|overdue)$/u.test(intent))
    return { message: overdue.length ? `Просроченные задачи: ${overdue.length}.` : "Просроченных задач нет.", tasks: sorted(overdue) };
  if (/^(что на проверке|на проверке|review)$/u.test(intent))
    return { message: review.length ? `Задачи на проверке: ${review.length}.` : "Задач на проверке нет.", tasks: sorted(review) };
  if (/^(нагрузка|нагрузка команды|workload)$/u.test(intent)) {
    const counts = new Map<string, { id: string; name: string; count: number }>();
    let unassigned = 0;
    for (const task of active) {
      const assigned = confirmedAssignment(plan, task.id)?.people ?? [];
      if (!assigned.length) { unassigned++; continue; }
      for (const person of assigned) {
        const id = person.personId;
        counts.set(id, { id, name: person.name, count: (counts.get(id)?.count ?? 0) + 1 });
      }
    }
    const workload = Array.from(counts.values())
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ru"));
    return { message: `Загрузка по подтверждённым назначениям. Открытых задач без привязки к справочнику: ${unassigned}.`, workload };
  }

  const base = { planId: plan.id, version: plan.version };
  const create = createPattern.exec(command);
  if (create) {
    const title = (create[1] ?? create[2]).trim();
    if (!title || title.length > 500) return { message: "Укажите название задачи от 1 до 500 символов." };
    if (tasks.some((task) => normalizeSearch(task.title) === normalizeSearch(title)))
      return { message: "Задача с таким названием уже есть в этом плане." };
    return { message: "Новая задача появится в плане только после подтверждения.", proposal: {
      ...base, title, change: { kind: "create", title },
      field: "Задача", before: "Нет", after: "Новая задача · Идея",
    } };
  }
  const deadline = deadlinePattern.exec(command);
  const move = movePattern.exec(command);
  const assign = assignPattern.exec(command);
  const match = deadline ?? move ?? assign;
  if (match) {
    const candidates = findTask(tasks, match[1] ?? match[2]);
    if (candidates.length !== 1) return {
      message: candidates.length ? "Найдено несколько задач. Укажите точное название." : "В выбранном плане нет такой задачи.",
      tasks: candidates,
    };
    const task = candidates[0];
    if (!unfinished(task)) return { message: "Завершённые и отменённые задачи меняются только в редакторе." };
    if (assign) {
      const name = normalizeSearch(assign[3] ?? assign[4]);
      const matches = people.filter((person) => person.membershipStatus === "active" &&
        [person.displayName, ...person.aliases].some((value) => normalizeSearch(value) === name));
      if (matches.length !== 1) return { message: matches.length
        ? "В справочнике несколько активистов с таким именем. Укажите уникальный псевдоним."
        : "Активист с таким именем не найден. Проверьте справочник." };
      const person = matches[0];
      const current = confirmedAssignment(plan, task.id);
      if (current?.people.some((item) => item.personId === person.id))
        return { message: "Этот активист уже назначен на задачу." };
      return { message: "Проверьте назначение. Текущие исполнители сохранятся.", proposal: {
        ...base, title: task.title, change: { kind: "assign", taskId: task.id, personId: person.id, personVersion: person.version },
        field: "Исполнители", before: task.assignee || "Не назначены",
        after: [task.assignee, person.displayName].filter(Boolean).join(", "),
      } };
    }
    const target = match[3].trim();
    if (deadline) {
      if (!taskSchema.shape.deadline.safeParse(target).success) return { message: "Укажите существующую дату в формате ГГГГ-ММ-ДД." };
      if (task.deadline === target) return { message: "У задачи уже стоит этот дедлайн." };
      return { message: "Проверьте новый дедлайн.", proposal: {
        ...base, title: task.title, change: { kind: "deadline", taskId: task.id, date: target },
        field: "Дедлайн", before: task.deadline ?? "Не назначен", after: target,
      } };
    }
    const aliases = { "производство": "production", "на съемку": "production", "съемка": "production", "монтаж": "editing", "на монтаж": "editing", "на проверку": "review", "идею": "idea" };
    const normalized = normalizeSearch(target);
    const stage = editStages.find((key) => key === normalized || normalizeSearch(stageLabels[key]) === normalized ||
      aliases[normalized as keyof typeof aliases] === key);
    if (!stage) return { message: "Допустимые этапы: Идея, Назначено, Производство, Монтаж и На проверке. Агент не публикует задачи." };
    const assigned = Boolean(confirmedAssignment(plan, task.id)?.people.length);
    if (stage === "assigned" && !assigned) return { message: "Сначала привяжите исполнителя из справочника в редакторе." };
    const before = productionStage(task, taskEditorial(plan, task.id), assigned);
    if (stage === before) return { message: "Задача уже на этом этапе." };
    return { message: "Проверьте смену этапа.", proposal: {
      ...base, title: task.title, change: { kind: "stage", taskId: task.id, stage },
      field: "Этап", before: before ? stageLabels[before] : "Нет", after: stageLabels[stage],
    } };
  }
  return { message: 'Не распознал команду. Попробуйте «Сводка», «Что просрочено», «Нагрузка», Создай задачу «Название», Дедлайн «Название» ГГГГ-ММ-ДД или Перемести «Название» в Монтаж.' };
}

export function applyProposal(plan: Plan | undefined, proposal: Proposal, newId: () => string, person?: Person): Plan {
  if (!plan || plan.id !== proposal.planId || plan.version !== proposal.version)
    throw new Error("План изменился. Отправьте команду заново и проверьте новое предложение.");
  const { change } = proposal;
  if (change.kind === "create") {
    const id = newId();
    const task = taskSchema.parse({ id, title: change.title, priority: "medium", status: "todo" });
    return { ...plan, tasks: { ...plan.tasks, [id]: task }, blocks: [
      ...plan.blocks, { id: newId(), type: "task", props: { taskId: id } },
    ] };
  }
  const task = tasksInPlan(plan).find((item) => item.id === change.taskId);
  if (!task || !unfinished(task)) throw new Error("Задача больше недоступна для изменения.");
  if (change.kind === "assign") {
    if (!person || person.id !== change.personId || person.version !== change.personVersion || person.membershipStatus !== "active")
      throw new Error("Данные активиста изменились. Отправьте команду заново.");
    const current = confirmedAssignment(plan, task.id);
    const added = makeAssignment([person], current?.legacyText ?? task.assignee);
    if (!added) throw new Error("Не удалось добавить активиста.");
    return setTaskAssignment(plan, task.id, { ...added, people: [...(current?.people ?? []), ...added.people] });
  }
  if (change.kind === "stage") return moveTaskToStage(plan, task.id, change.stage);
  const updated = taskSchema.parse({ ...task, deadline: change.date });
  return { ...plan, tasks: { ...plan.tasks, [task.id]: updated } };
}
