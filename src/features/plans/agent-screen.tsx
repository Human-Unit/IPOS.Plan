"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Clock3, FileText, Layers, ListTodo, MapPin, Send, ShieldCheck } from "lucide-react";
import { WorkspaceHeader } from "@/components/plan/workspace-header";
import { Button } from "@/components/ui/button";
import { assignmentRows, type AssignmentRow } from "@/features/activists/workload";
import { confirmedAssignment, taskHref } from "@/features/activists/task-assignments";
import { useEditorialPlans } from "@/features/editorial/use-editorial-plans";
import { errorMessage } from "@/lib/labels";
import type { Plan } from "@/lib/schema/plan";
import { deadlineInfo, emptyTaskFilter, matchesTask, normalizeSearch, taskStats } from "./productivity";
import { savePlan, uid } from "./repository";
import { useLocalDate } from "./use-local-date";

const shortcuts = [
  { key: "summary", label: "Сводка", icon: FileText, prompt: "Покажи сводку по плану" },
  { key: "overdue", label: "Просрочено", icon: Clock3, prompt: "Какие задачи просрочены?" },
  { key: "review", label: "На проверке", icon: CheckCircle2, prompt: "Какие задачи на проверке?" },
  { key: "workload", label: "Нагрузка", icon: ListTodo, prompt: "Покажи нагрузку по плану" },
] as const;

type Answer = { text: string; tasks?: AssignmentRow[]; people?: { id: string; name: string; count: number }[]; href?: string; label?: string };
type Proposal = { plan: Plan; title: string };

function answerFor(plan: Plan, input: string, today: string): Answer {
  const rows = assignmentRows([plan]);
  const tasks = rows.map(row => row.task);
  const command = shortcuts.find(({ prompt }) => normalizeSearch(prompt) === normalizeSearch(input))?.key;
  switch (command) {
    case "summary": {
      const stats = taskStats(tasks, today);
      return { text: `Задач в плане: ${tasks.length}. Не завершено: ${stats.unfinished}. Готово: ${stats.completed}.` };
    }
    case "overdue": {
      const late = rows.filter(row => deadlineInfo(row.task, today).kind === "overdue");
      return { text: late.length ? `Просрочено задач: ${late.length}.` : "В этом плане нет просроченных задач.", tasks: late };
    }
    case "review": {
      const review = rows.filter(({ task }) => task.status === "review");
      return { text: review.length ? `На проверке: ${review.length}.` : "В этом плане нет задач на проверке.", tasks: review };
    }
    case "workload": {
      const people = new Map<string, { id: string; name: string; count: number }>();
      let assigned = 0;
      for (const { task } of rows) {
        if (task.status === "done" || task.status === "cancelled") continue;
        const participants = confirmedAssignment(plan, task.id)?.people ?? [];
        if (participants.length) assigned++;
        for (const person of participants) {
          const record = people.get(person.personId);
          people.set(person.personId, { id: person.personId, name: person.name, count: (record?.count ?? 0) + 1 });
        }
      }
      const outstanding = taskStats(tasks, today).unfinished;
      return {
        text: `Незавершённых задач с привязкой к профилю: ${assigned} из ${outstanding}.`,
        people: [...people.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ru")),
        href: "/activists/workload",
        label: "Нагрузка команды",
      };
    }
    default: {
      const matches = rows.filter(({ task }) => matchesTask(task, { ...emptyTaskFilter, query: input }, today));
      return { text: matches.length ? `Найдено задач: ${matches.length}.` : "Задач по запросу не найдено. Можно ввести название, имя ответственного или выбрать быстрый запрос.", tasks: matches };
    }
  }
}

export function AgentScreen() {
  const data = useEditorialPlans();
  const today = useLocalDate();
  const input = useRef<HTMLTextAreaElement>(null);
  const [planId, setPlanId] = useState("");
  const [request, setRequest] = useState("");
  const [answer, setAnswer] = useState<Answer>();
  const [proposal, setProposal] = useState<Proposal>();
  const [busy, setBusy] = useState(false);
  const plans = data?.plans ?? [];
  const selected = plans.find(plan => plan.id === planId) ?? plans[0];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || busy || !request.trim()) return;
    setProposal(undefined);
    const match = request.trim().match(/^(?:добавь|создай) задачу\s*:\s*(.*)$/i);
    if (match) {
      const title = match[1].trim();
      if (!title || title.length > 500) {
        setAnswer({ text: "Укажите название задачи длиной от 1 до 500 символов." });
        return;
      }
      setAnswer(undefined);
      setProposal({ plan: selected, title });
      return;
    }
    setAnswer(answerFor(selected, request.trim(), today));
  }

  async function confirm() {
    if (!proposal || busy) return;
    setBusy(true);
    try {
      const { plan, title } = proposal;
      const taskId = uid();
      await savePlan({
        ...plan,
        blocks: [...plan.blocks, { id: uid(), type: "task", props: { taskId } }],
        tasks: { ...plan.tasks, [taskId]: { id: taskId, title, status: "todo", priority: "medium" } },
      });
      setProposal(undefined);
      setRequest("");
      setAnswer({ text: "Задача добавлена в план.", href: taskHref(plan.id, taskId), label: "Открыть задачу" });
    } catch (cause) {
      setProposal(undefined);
      setAnswer({ text: errorMessage(cause) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <WorkspaceHeader />
      <main className="ipos-agent">
        <section className="ipos-agent-workspace" aria-labelledby="agent-title">
          <div>
            <h1 id="agent-title">Что в плане<br />на сегодня?</h1>
            <p className="ipos-agent-intro">Проверьте задачи и сроки медиасектора или откройте сводку по плану.</p>
            <form className="ipos-composer" onSubmit={submit}>
              <div className="ipos-plan-picker">
                <label htmlFor="agent-plan">Текущий план</label>
                <span><Layers size={16} aria-hidden="true" />
                  <select id="agent-plan" value={selected?.id ?? ""} disabled={!selected || busy} onChange={event => {
                    setPlanId(event.target.value);
                    setAnswer(undefined);
                    setProposal(undefined);
                  }}>
                    {!selected && <option value="">{data ? "Нет сохранённых планов" : "Загружаем планы…"}</option>}
                    {plans.map(plan => <option key={plan.id} value={plan.id}>{plan.title}</option>)}
                  </select>
                </span>
              </div>
              <div className="ipos-prompt">
                <label className="sr-only" htmlFor="agent-request">Команда или вопрос</label>
                <textarea id="agent-request" ref={input} value={request} onChange={event => setRequest(event.target.value)} placeholder="Напишите команду или вопрос…" rows={2} maxLength={520} required disabled={!selected || busy} />
                <Button type="submit" size="icon" aria-label="Отправить" disabled={!selected || busy || !request.trim()}><Send size={20} aria-hidden="true" /></Button>
              </div>
            </form>
            <div className="ipos-shortcuts" role="group" aria-label="Быстрые запросы">
              {shortcuts.map(({ label, icon: Icon, prompt }) => <Button key={label} type="button" variant="outline" disabled={!selected || busy} onClick={() => {
                setRequest(prompt);
                input.current?.focus();
              }}><Icon size={16} aria-hidden="true" />{label}</Button>)}
            </div>
            <p className="ipos-agent-note"><ShieldCheck size={16} aria-hidden="true" />Изменения применяются после подтверждения.</p>
            {data?.error ? <p className="ipos-notice" role="alert">{data.error}</p> : data && !selected
              ? <p className="ipos-empty-copy"><Link href="/">Откройте библиотеку</Link>, чтобы добавить план.</p>
              : selected && <p className="ipos-agent-hint">Для новой задачи введите «Создай задачу: Название».</p>}
            {proposal && <section className="ipos-agent-answer" aria-label="Подтверждение новой задачи">
              <h2>Добавить задачу в «{proposal.plan.title}»?</h2>
              <p>{proposal.title}</p>
              <div className="ipos-actions">
                <Button disabled={busy} onClick={() => void confirm()}>{busy ? "Добавляем…" : "Подтвердить"}</Button>
                <Button disabled={busy} variant="outline" onClick={() => setProposal(undefined)}>Отмена</Button>
              </div>
            </section>}
            {answer && <section className="ipos-agent-answer" aria-label="Ответ агента">
              <p role="status">{answer.text}</p>
              {!!answer.tasks?.length && <ul>{answer.tasks.slice(0, 10).map(row => (
                <li key={row.task.id}><Link href={taskHref(row.planId, row.task.id)}>{row.task.title || "Задача без названия"}</Link></li>
              ))}</ul>}
              {!!answer.people?.length && <ul>{answer.people.slice(0, 10).map(person => (
                <li key={person.id}><Link href={`/activists/${encodeURIComponent(person.id)}`}>{person.name}</Link> · {person.count}</li>
              ))}</ul>}
              {answer.href && <Link href={answer.href}>{answer.label}</Link>}
            </section>}
          </div>
        </section>
        <figure className="ipos-agent-campus">
          <Image src="/brand/campus-dushanbe.webp" alt="Иллюстрация здания филиала МГУ в Душанбе в сумерках" fill sizes="(max-width: 760px) 100vw, 49vw" preload />
          <figcaption>
            <strong>Филиал МГУ<br />в Душанбе</strong>
            <span><span><MapPin size={15} aria-hidden="true" />ул. Бохтар, 35/1</span><span>Иллюстрация</span></span>
          </figcaption>
        </figure>
      </main>
    </>
  );
}
