import { assignmentRows, type AssignmentRow } from "@/features/activists/workload";
import { confirmedAssignment, setTaskAssignment } from "@/features/activists/task-assignments";
import { calendarEvents, type CalendarEvent } from "@/features/editorial/calendar";
import type { Person } from "@/lib/schema/person";
import type { Plan } from "@/lib/schema/plan";
import { deadlineInfo, emptyTaskFilter, matchesTask, normalizeSearch, taskStats, unfinished } from "./productivity";
import { uid } from "./repository";

export type AgentAnswer = {
  text: string;
  tasks?: AssignmentRow[];
  events?: CalendarEvent[];
  people?: { id: string; name: string; count: number }[];
  href?: string;
  label?: string;
  error?: boolean;
};

export type AgentProposal = { plan: Plan } & (
  { kind: "create"; title: string } |
  { kind: "assign"; taskId: string; title: string; person: Person }
);

export const agentPrompts = {
  summary: "Покажи сводку по плану",
  overdue: "Какие задачи просрочены?",
  review: "Какие задачи на проверке?",
  workload: "Покажи нагрузку по плану",
  calendar: "Что в календаре на ближайшие 7 дней?",
};

const unquote = (value: string) => value.trim().replace(/^(?:«([^»]*)»|"([^"]*)")$/, "$1$2").trim();

export function runAgentCommand(plan: Plan, input: string, today: string, people: Person[], peopleError: string): AgentAnswer | AgentProposal {
  const rows = assignmentRows([plan]);
  const text = input.trim();
  const create = text.match(/^(?:добавь|создай)\s+задачу(?:\s*:\s*|\s+|$)([\s\S]*)$/iu);
  if (create) {
    const title = unquote(create[1]);
    return title && title.length <= 500
      ? { kind: "create", plan, title }
      : { text: "Укажите название задачи длиной от 1 до 500 символов.", error: true };
  }
  if (/^назначь(?:\s|$)/iu.test(text)) {
    const match = text.match(/^назначь\s+(?:«([^»]+)»|"([^"]+)")\s+([\s\S]+)$/iu);
    if (!match) return { text: "Пример команды: Назначь «Название задачи» Имя Фамилия.", error: true };
    if (peopleError) return { text: peopleError, error: true };
    const taskName = normalizeSearch(match[1] ?? match[2]);
    const personName = normalizeSearch(unquote(match[3]));
    const tasks = rows.filter(({ task }) => normalizeSearch(task.title) === taskName);
    if (tasks.length !== 1) return { text: tasks.length ? "В плане несколько задач с таким названием. Откройте нужную задачу." : "Задача с таким названием не найдена в активном плане.", tasks, error: true };
    const { task } = tasks[0];
    if (!unfinished(task)) return { text: "Можно назначать участников только на незавершённые задачи.", error: true };
    const named = people.filter(person => normalizeSearch(person.displayName) === personName);
    const matches = named.length ? named : people.filter(person => person.aliases.some(alias => normalizeSearch(alias) === personName));
    if (matches.length !== 1) return {
      text: matches.length ? "В справочнике несколько совпадений. Откройте задачу и выберите нужный профиль." : "Участник не найден. Введите имя как в справочнике команды.",
      href: "/activists", label: "Открыть команду", error: true,
    };
    const person = matches[0];
    if (person.membershipStatus === "inactive") return { text: "Назначение недоступно для неактивного профиля.", error: true };
    if (confirmedAssignment(plan, task.id)?.people.some(existing => existing.personId === person.id)) return { text: `${person.displayName} уже в списке участников этой задачи.` };
    return { kind: "assign", plan, taskId: task.id, title: task.title, person };
  }

  const query = normalizeSearch(text).replace(/[.!?]+$/, "");
  const isPrompt = (key: keyof typeof agentPrompts) => query === normalizeSearch(agentPrompts[key]).replace(/[.!?]+$/, "");
  const tasks = rows.map(row => row.task);
  if (isPrompt("summary") || /^сводка(?: по плану)?$/.test(query)) {
    const stats = taskStats(tasks, today);
    return { text: `Задач в плане: ${tasks.length}. Не завершено: ${stats.unfinished}. Готово: ${stats.completed}.` };
  }
  if (isPrompt("overdue") || /^(просрочено|покажи,? что просрочено)$/.test(query)) {
    const late = rows.filter(row => deadlineInfo(row.task, today).kind === "overdue");
    return { text: late.length ? `Просрочено задач: ${late.length}.` : "В этом плане нет просроченных задач.", tasks: late };
  }
  if (isPrompt("review") || /^(на проверке|что сейчас на согласовании)$/.test(query)) {
    const review = rows.filter(({ task }) => task.status === "review");
    return { text: review.length ? `На проверке: ${review.length}.` : "В этом плане нет задач на проверке.", tasks: review };
  }
  if (isPrompt("workload") || query === "нагрузка") {
    const participants = new Map<string, { id: string; name: string; count: number }>();
    let assigned = 0;
    for (const { task } of rows) {
      if (!unfinished(task)) continue;
      const confirmed = confirmedAssignment(plan, task.id)?.people ?? [];
      if (confirmed.length) assigned++;
      for (const person of confirmed) {
        const count = (participants.get(person.personId)?.count ?? 0) + 1;
        participants.set(person.personId, { id: person.personId, name: person.name, count });
      }
    }
    return {
      text: `Незавершённых задач с привязкой к профилю: ${assigned} из ${taskStats(tasks, today).unfinished}.`,
      people: [...participants.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ru")),
      href: "/activists/workload", label: "Нагрузка команды",
    };
  }
  if (isPrompt("calendar") || /^(календарь|покажи календарь)$/.test(query)) {
    const end = new Date(`${today}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 7);
    const lastDay = today && end.toISOString().slice(0, 10);
    const events = calendarEvents(rows).filter(event => event.day >= today && event.day <= lastDay && (
      event.kind === "deadline" ? unfinished(event.row.task) : event.row.task.status !== "cancelled" && event.row.editorial?.stage !== "published"
    ));
    return {
      text: events.length ? `Событий в ближайшие 7 дней: ${events.length}.` : "До конца ближайших 7 дней в этом плане нет дедлайнов и публикаций.",
      events, href: "/calendar", label: "Открыть календарь",
    };
  }
  const matches = rows.filter(({ task }) => matchesTask(task, { ...emptyTaskFilter, query: text }, today));
  return { text: matches.length ? `Найдено задач: ${matches.length}.` : "Задач по запросу не найдено. Введите название, имя ответственного или выберите быстрый запрос.", tasks: matches };
}

export function prepareAgentChange(proposal: AgentProposal) {
  const { plan, title } = proposal;
  if (proposal.kind === "assign") {
    const { taskId, person } = proposal;
    const current = confirmedAssignment(plan, taskId);
    return { taskId, next: setTaskAssignment(plan, taskId, {
      legacyText: current?.legacyText ?? plan.tasks[taskId].assignee ?? "",
      people: [...(current?.people ?? []), { personId: person.id, name: person.displayName }],
    }) };
  }
  const taskId = uid();
  return { taskId, next: {
    ...plan,
    blocks: [...plan.blocks, { id: uid(), type: "task" as const, props: { taskId } }],
    tasks: { ...plan.tasks, [taskId]: { id: taskId, title, status: "todo" as const, priority: "medium" as const } },
  } };
}
