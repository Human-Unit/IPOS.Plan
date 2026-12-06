"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import {
  BarChart3, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, Clock3,
  FileText, Layers, Plus, Send, Sparkles,
} from "lucide-react";
import { Select } from "radix-ui";
import { WorkspaceHeader } from "@/components/plan/workspace-header";
import { Button } from "@/components/ui/button";
import { usePeople } from "@/features/activists/people-hooks";
import { getPerson } from "@/features/activists/people-repository";
import { taskHref } from "@/features/activists/task-assignments";
import { assignmentRows } from "@/features/activists/workload";
import { displayDay } from "@/features/editorial/calendar";
import { useEditorialPlans } from "@/features/editorial/use-editorial-plans";
import { errorMessage } from "@/lib/labels";
import { agentPrompts, prepareAgentChange, runAgentCommand, type AgentAnswer, type AgentProposal } from "./agent-commands";
import { localDate, unfinished } from "./productivity";
import { savePlan, uid } from "./repository";

const shortcuts = [
  { label: "Сводка", icon: FileText, prompt: agentPrompts.summary },
  { label: "Просрочено", icon: Clock3, prompt: agentPrompts.overdue },
  { label: "На проверке", icon: CheckCircle2, prompt: agentPrompts.review },
  { label: "Нагрузка", icon: BarChart3, prompt: agentPrompts.workload },
  { label: "Календарь", icon: CalendarDays, prompt: agentPrompts.calendar },
];

type AgentTurn = { id: string; request: string; result: AgentAnswer | AgentProposal };
const emptyThread: AgentTurn[] = [];
const cancelled: AgentAnswer = { text: "Изменение отменено." };

export function AgentScreen() {
  const data = useEditorialPlans();
  const roster = usePeople();
  const input = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const proposalHeading = useRef<HTMLHeadingElement>(null);
  const answerPanel = useRef<HTMLElement>(null);
  const focusAnswer = useRef(false);
  const saving = useRef(false);
  const [planId, setPlanId] = useState("");
  const [request, setRequest] = useState("");
  const [threads, setThreads] = useState<Record<string, AgentTurn[]>>({});
  const [busy, setBusy] = useState(false);
  const plans = data?.plans ?? [];
  const selected = plans.find(plan => plan.id === planId) ?? plans[0];
  const turns = selected ? threads[selected.id] ?? emptyThread : emptyThread;
  const latest = turns.at(-1);
  const proposal = latest && "kind" in latest.result ? latest.result : undefined;
  const canCompose = Boolean(selected) && !busy;
  const exampleTask = selected && assignmentRows([selected]).find(({ task }) => unfinished(task) && task.title.trim() && !task.title.includes("»"))?.task.title;
  const examplePerson = roster.people.find(person => person.membershipStatus !== "inactive" && !person.displayName.includes("»"));
  const examples = [
    { label: "Создай задачу «Сценарий Reels»", prompt: "Создай задачу «Сценарий Reels»" },
    { label: "Назначить участника на задачу", prompt: "Назначь «" + (exampleTask ?? "Название задачи") + "» «" + (examplePerson?.displayName ?? "Имя участника") + "»" },
    { label: "Покажи, что просрочено", prompt: "Покажи, что просрочено" },
    { label: "Что сейчас на согласовании?", prompt: "Что сейчас на согласовании?" },
  ];

  useEffect(() => {
    const viewport = transcript.current;
    if (viewport) viewport.scrollTop = latest ? viewport.scrollHeight : 0;
    if (proposal) proposalHeading.current?.focus();
    else if (latest && focusAnswer.current) {
      focusAnswer.current = false;
      answerPanel.current?.focus();
    }
  }, [latest, proposal, selected?.id]);

  function replaceResult(id: string, turnId: string, result: AgentAnswer) {
    setThreads(previous => ({
      ...previous,
      [id]: (previous[id] ?? []).map(turn => turn.id === turnId ? { ...turn, result } : turn),
    }));
  }

  function switchPlan(id: string) {
    if (selected && proposal && latest) replaceResult(selected.id, latest.id, cancelled);
    setPlanId(id);
    setRequest("");
  }

  function newChat() {
    if (!selected || busy) return;
    setThreads(previous => ({ ...previous, [selected.id]: emptyThread }));
    setRequest("");
    input.current?.focus();
  }

  function fillPrompt(prompt: string) {
    if (selected) setPlanId(selected.id);
    setRequest(prompt);
    input.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const command = request.trim();
    if (!selected || busy || !command) return;
    setPlanId(selected.id);
    const result = runAgentCommand(selected, command, localDate(), roster.people, roster.ready ? roster.error : "Справочник команды ещё загружается. Повторите запрос через несколько секунд.");
    const turn: AgentTurn = { id: uid(), request: command, result };
    setThreads(previous => ({
      ...previous,
      [selected.id]: [...(previous[selected.id] ?? []).map(item => "kind" in item.result ? { ...item, result: cancelled } : item), turn],
    }));
    setRequest("");
    if (!("kind" in result)) input.current?.focus();
  }

  async function confirm() {
    if (!proposal || !latest || saving.current) return;
    saving.current = true;
    focusAnswer.current = true;
    setBusy(true);
    try {
      if (proposal.kind === "assign") {
        const current = await getPerson(proposal.person.id);
        if (!current || current.version !== proposal.person.version) {
          throw new Error("Профиль участника изменился. Повторите запрос и проверьте назначение.");
        }
      }
      const { taskId, next } = prepareAgentChange(proposal);
      await savePlan(next);
      replaceResult(proposal.plan.id, latest.id, {
        text: proposal.kind === "create" ? "Задача добавлена в план." : "Участник назначен. " + proposal.person.displayName + " теперь в списке участников задачи.",
        href: taskHref(next.id, taskId), label: "Открыть задачу",
      });
    } catch (cause) {
      replaceResult(proposal.plan.id, latest.id, { text: errorMessage(cause), error: true });
    } finally {
      setBusy(false);
      saving.current = false;
    }
  }

  function cancel() {
    if (proposal && latest) replaceResult(proposal.plan.id, latest.id, cancelled);
    input.current?.focus();
  }

  function chooseExample(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    button.closest("details")?.removeAttribute("open");
    if (button.dataset.prompt) fillPrompt(button.dataset.prompt);
  }

  const starterButtons = examples.map(({ label, prompt }) => (
    <button key={label} type="button" disabled={!canCompose} data-prompt={prompt} onClick={chooseExample}>
      {label}<ChevronRight size={16} aria-hidden="true" />
    </button>
  ));

  return (
    <div className="ipos-agent-shell">
      <WorkspaceHeader />
      <main className="ipos-agent-stage" aria-labelledby="agent-title" data-started={turns.length > 0 || undefined}>
        <div className="ipos-agent-toolbar">
          <h1 id="agent-title"><Sparkles size={19} aria-hidden="true" />Агент медиасектора</h1>
          <div className="ipos-agent-toolbar-actions">
            {selected && plans.length > 1 ? (
              <Select.Root value={selected.id} disabled={busy} onValueChange={switchPlan}>
                <Select.Trigger className="ipos-agent-picker" aria-label="Активный план">
                  <Layers size={17} aria-hidden="true" />
                  <span className="ipos-agent-picker-label">Активный план</span>
                  <span className="ipos-agent-plan-title"><Select.Value /></span>
                  <Select.Icon asChild><ChevronDown size={16} aria-hidden="true" /></Select.Icon>
                </Select.Trigger>
                <Select.Content className="ipos-agent-plan-menu" position="popper" sideOffset={8} collisionPadding={12}>
                  <Select.Viewport className="ipos-agent-plan-options">
                    {plans.map(plan => (
                      <Select.Item key={plan.id} value={plan.id} className="ipos-agent-plan-option">
                        <Select.ItemText>{plan.title}</Select.ItemText>
                        <Select.ItemIndicator><Check size={16} aria-hidden="true" /></Select.ItemIndicator>
                      </Select.Item>
                    ))}
                  </Select.Viewport>
                </Select.Content>
              </Select.Root>
            ) : (
              <div className="ipos-agent-picker">
                <Layers size={17} aria-hidden="true" />
                <span className="ipos-agent-picker-label">Активный план</span>
                <span className="ipos-agent-plan-title">{selected?.title ?? (data ? "Нет сохранённых планов" : "Загружаем планы…")}</span>
              </div>
            )}
            <Button type="button" variant="outline" className="ipos-agent-new-chat" disabled={!canCompose || (!turns.length && !request)} onClick={newChat}>
              <Plus size={17} aria-hidden="true" /><span>Новый чат</span>
            </Button>
          </div>
        </div>
        <div className="ipos-agent-viewport" ref={transcript} role="region" aria-label="Переписка" tabIndex={turns.length ? 0 : undefined}>
          {turns.length ? (
            <ol className="ipos-agent-thread" aria-label="Диалог с агентом">
              {turns.map(turn => {
                const result = turn.result;
                const active = turn === latest;
                return (
                  <li className="ipos-agent-turn" key={turn.id}>
                    <p className="ipos-agent-message"><span className="sr-only">Вы. </span>{turn.request}</p>
                    <div className="ipos-agent-reply">
                      <span className="ipos-agent-avatar"><Sparkles size={17} aria-hidden="true" /></span>
                      {"kind" in result ? (
                        <section className="ipos-agent-answer ipos-agent-proposal" aria-label="Подтверждение изменения" onKeyDown={event => {
                          if (event.key === "Escape" && !busy) cancel();
                        }}>
                          <h2 ref={proposalHeading} tabIndex={-1}>{result.kind === "create" ? "Добавить задачу?" : "Назначить участника?"}</h2>
                          <p>План «{result.plan.title}» · {result.title}</p>
                          {result.kind === "assign" && <p>Участник · {result.person.displayName}</p>}
                          <div className="ipos-actions">
                            <Button disabled={busy} onClick={() => void confirm()}>{busy ? "Сохраняем…" : "Подтвердить"}</Button>
                            <Button disabled={busy} variant="outline" onClick={cancel}>Отмена</Button>
                          </div>
                        </section>
                      ) : (
                        <section className="ipos-agent-answer" aria-label={active ? "Ответ агента" : undefined} ref={active ? answerPanel : undefined} tabIndex={active ? -1 : undefined}>
                          <p role={active ? result.error ? "alert" : "status" : undefined} className={result.error ? "ipos-agent-reply-error" : undefined}>{result.text}</p>
                          {!!result.tasks?.length && <ul>{result.tasks.slice(0, 10).map(row => (
                            <li key={row.task.id}><Link href={taskHref(row.planId, row.task.id)}>{row.task.title || "Задача без названия"}</Link></li>
                          ))}</ul>}
                          {!!result.events?.length && <ul>{result.events.slice(0, 10).map(({ day, kind, row }) => (
                            <li key={kind + row.task.id}><time dateTime={day}>{displayDay(day)}</time> · {kind === "publication" ? "Публикация" : "Дедлайн"} · <Link href={taskHref(row.planId, row.task.id)}>{row.task.title || "Задача без названия"}</Link></li>
                          ))}</ul>}
                          {!!result.people?.length && <ul>{result.people.slice(0, 10).map(person => (
                            <li key={person.id}><Link href={"/activists/" + encodeURIComponent(person.id)}>{person.name}</Link> · {person.count}</li>
                          ))}</ul>}
                          {result.href && <Link href={result.href}>{result.label}</Link>}
                        </section>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="ipos-agent-welcome">
              <span className="ipos-agent-avatar"><Sparkles size={29} aria-hidden="true" /></span>
              <h2>С чего начнём?</h2>
              {data?.error ? <p role="alert">{data.error}</p> : data && !selected
                ? <p><Link href="/">Откройте контент-планы</Link>, чтобы добавить план.</p>
                : <p>Спросите о задачах, сроках или согласовании в активном плане.</p>}
              {selected && <div className="ipos-agent-starters" role="group" aria-label="Быстрые примеры">{starterButtons}</div>}
            </div>
          )}
        </div>
        <div className="ipos-agent-dock">
          <div className="ipos-agent-shortcuts" role="group" aria-label="Быстрые запросы">
            {shortcuts.map(({ label, icon: Icon, prompt }) => (
              <Button key={label} type="button" variant="outline" disabled={!canCompose} onClick={() => fillPrompt(prompt)}>
                <Icon size={16} aria-hidden="true" />{label}
              </Button>
            ))}
            {!!turns.length && <details className="ipos-agent-more">
              <summary>Примеры<ChevronDown size={14} aria-hidden="true" /></summary>
              <div className="ipos-agent-starters">{starterButtons}</div>
            </details>}
          </div>
          <form onSubmit={submit} className="ipos-agent-form">
            <div className="ipos-agent-composer">
              <label className="sr-only" htmlFor="agent-request">Команда или вопрос</label>
              <textarea id="agent-request" ref={input} value={request} onChange={event => setRequest(event.target.value)} onKeyDown={event => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }} placeholder="Сообщение агенту…" rows={1} maxLength={560} required disabled={!canCompose} />
              <Button type="submit" size="icon" aria-label="Отправить" disabled={!canCompose || !request.trim()}><Send size={19} aria-hidden="true" /></Button>
            </div>
          </form>
          <p>Изменения задач требуют подтверждения.</p>
        </div>
      </main>
    </div>
  );
}
