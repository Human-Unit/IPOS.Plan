"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Bot, Check, Send } from "lucide-react";
import { Brand } from "@/components/plan/brand";
import { ThemeControl } from "@/components/theme/theme-control";
import { Button } from "@/components/ui/button";
import { useLiveQuery } from "dexie-react-hooks";
import { getPerson, listPeople } from "@/features/activists/people-repository";
import { taskHref } from "@/features/activists/task-assignments";
import { useEditorialPlans } from "@/features/editorial/use-editorial-plans";
import { savePlan, uid } from "@/features/plans/repository";
import { useLocalDate } from "@/features/plans/use-local-date";
import { db } from "@/lib/db/database";
import { errorMessage, statusLabels } from "@/lib/labels";
import { applyProposal, runCommand } from "./commands";
import "./manager-agent.css";

const shortcuts = ["Сводка", "Что просрочено?", "Что на проверке?", "Нагрузка"];

export function ManagerAgentScreen({ aiAvailable }: { aiAvailable: boolean }) {
  const library = useEditorialPlans();
  const today = useLocalDate();
  const roster = useLiveQuery(async () => {
    try { return await listPeople(); } catch { return []; }
  });
  const [selected, setSelected] = useState("");
  const [input, setInput] = useState("");
  const [reply, setReply] = useState<ReturnType<typeof runCommand>>();
  const [sent, setSent] = useState("");
  const [interpreted, setInterpreted] = useState("");
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const gate = useRef(false);
  const plans = library?.plans ?? [];
  const plan = plans.find((item) => item.id === selected);
  const proposal = reply?.proposal;
  const stale = Boolean(proposal && proposal.version !== plan?.version);

  function send(value: string) {
    if (!plan || !today || gate.current || !value.trim()) return;
    setNotice("");
    setFailure("");
    setSent(value.trim());
    setInterpreted("");
    setReply(runCommand(plan, value, today, roster));
    setInput("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(input);
  }

  async function interpret() {
    if (!plan || !today || !input.trim() || gate.current || !aiAvailable) return;
    gate.current = true;
    setBusy(true);
    setReply(undefined);
    setNotice("");
    setFailure("");
    setInterpreted("");
    const instruction = input.trim();
    setSent(instruction);
    try {
      const response = await fetch("/api/agent/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.command !== "string" || result.command.length > 680)
        throw new Error(typeof result.error === "string" ? result.error : "Модель не вернула команду.");
      setInterpreted(result.command);
      setReply(runCommand(plan, result.command, today, roster));
      setInput("");
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
      gate.current = false;
    }
  }

  async function approve() {
    if (gate.current || !proposal || stale) return;
    gate.current = true;
    setBusy(true);
    setFailure("");
    try {
      // Re-read at confirmation; the repository also checks version transactionally.
      const current = await db.plans.get(proposal.planId);
      const person = proposal.change.kind === "assign" ? await getPerson(proposal.change.personId) : undefined;
      await savePlan(applyProposal(current, proposal, uid, person));
      setNotice("Изменение сохранено в плане.");
      setReply(undefined);
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
      gate.current = false;
    }
  }

  return <>
    <header className="manager-agent-header">
      <Brand />
      <details className="manager-agent-nav">
        <summary aria-label="Навигация рабочего пространства">☰ <span>Агент</span></summary>
        <nav aria-label="Рабочее пространство">
          <Link href="/">Контент-планы</Link>
          <Link href="/board">Доска</Link>
          <Link href="/calendar">Календарь</Link>
          <Link href="/activists">Активисты</Link>
          <Link href="/analytics">Аналитика</Link>
          <Link href="/admin">Админка</Link>
        </nav>
      </details>
      <ThemeControl />
    </header>
    <main className="people-page manager-agent" data-conversation={Boolean(sent || reply || notice || failure)}>
      <div className="manager-agent-heading">
        <div className="manager-agent-identity"><span>СТУДЕНЧЕСКИЙ СОВЕТ / ФИЛИАЛ МГУ</span><span>ДУШАНБЕ</span></div>
        <h1 aria-label="Агент медиасектора">{sent || reply || notice || failure ? "Агент медиасектора" : <>Создаём.<br />Организуем.</>}</h1>
        <p className="muted">Ваш помощник в работе медиасектора. Изменения сохраняются только после вашего подтверждения.</p>
      </div>
      {!library && <p role="status">Загрузка планов…</p>}
      {library?.error && <p role="alert" className="person-error">{library.error}</p>}
      {library && !library.error && !plans.length && <section className="manager-agent-panel">
        <h2>Нет локальных планов</h2>
        <p>Создайте или импортируйте план в этом браузере, чтобы начать.</p>
        <Button asChild><Link href="/">К планам <ArrowUpRight aria-hidden="true" /></Link></Button>
      </section>}
      {Boolean(plans.length) && <div className="manager-agent-layout">
        <section className="manager-agent-panel" aria-label="Команды агента">
          <label className="manager-agent-label" htmlFor="manager-plan">Контент-план</label>
          <select id="manager-plan" value={plan?.id ?? ""} disabled={busy} onChange={(event) => {
            setSelected(event.target.value); setReply(undefined); setInput(""); setSent(""); setInterpreted(""); setNotice(""); setFailure("");
          }}>
            <option value="">Выберите локальный план</option>
            {plans.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          <div className="manager-agent-shortcuts" aria-label="Быстрые команды">
            {shortcuts.map((command) => <Button key={command} type="button" variant="outline" disabled={!plan || !today || busy} onClick={() => send(command)}>{command}</Button>)}
          </div>
          <form onSubmit={submit}>
            <label className="manager-agent-label" htmlFor="manager-command">Команда</label>
            <textarea id="manager-command" value={input} maxLength={680} rows={3} disabled={!plan || busy}
              placeholder="Чем займёмся сегодня?" onChange={(event) => setInput(event.target.value)} />
            <div className="manager-agent-shortcuts">
              <Button type="submit" disabled={!plan || !today || busy || !input.trim()}><Send aria-hidden="true" /> Отправить команду</Button>
              {aiAvailable && <Button type="button" variant="outline" disabled={!plan || !today || busy || !input.trim()} onClick={() => void interpret()}><Bot aria-hidden="true" /> Разобрать с AI</Button>}
            </div>
            {aiAvailable && <small>Кнопка «Разобрать с AI» отправляет OpenAI только текст из поля «Команда». Не вводите конфиденциальные данные.</small>}
          </form>
          <section aria-label="Ответ агента" className="manager-agent-reply">
            {sent && <p className="manager-agent-sent"><strong>Вы:</strong> {sent}</p>}
            {interpreted && <p><strong>Распознанная команда:</strong> {interpreted}</p>}
            {reply && <p role="status">{reply.message}</p>}
            {reply?.tasks?.length && plan ? <ul>{reply.tasks.map((task) => <li key={task.id}>
              <Link href={taskHref(plan.id, task.id)}>{task.title || "Без названия"}</Link>
              <small>{statusLabels[task.status]}{task.deadline ? " · " + task.deadline : ""}</small>
            </li>)}</ul> : null}
            {reply?.workload?.length ? <ul>{reply.workload.map((person) => <li key={person.id}>
              {person.name}<small>Открытых задач: {person.count}</small>
            </li>)}</ul> : null}
            {notice && <p role="status">{notice}</p>}
            {failure && <p role="alert" className="person-error">{failure}</p>}
          </section>
          {proposal && <section className="manager-agent-proposal" aria-label="Предложенное изменение">
            <h2>Подтвердите изменение</h2>
            <p><strong>{proposal.title}</strong></p>
            <dl>
              <div><dt>{proposal.field} · Было</dt><dd>{proposal.before}</dd></div>
              <div><dt>{proposal.field} · Станет</dt><dd>{proposal.after}</dd></div>
            </dl>
            {stale && <p role="alert">План изменился. Отправьте команду заново.</p>}
            <div className="manager-agent-shortcuts">
              <Button disabled={busy || stale} onClick={() => void approve()}><Check aria-hidden="true" /> Применить изменение</Button>
              <Button variant="outline" disabled={busy} onClick={() => { setReply(undefined); setNotice("Предложение отклонено. План не изменён."); setFailure(""); }}>Отклонить</Button>
            </div>
          </section>}
        </section>
        <details className="manager-agent-panel manager-agent-help">
          <summary>Что можно сделать</summary>
          <p>Используйте быстрые команды для обзора или напишите одну команду с названием задачи в кавычках.</p>
          <ul>
            <li><code>Создай задачу «Сценарий Reels»</code></li>
            <li><code>Назначь «Интервью» «Амина»</code></li>
            <li><code>Дедлайн «Интервью» 2026-12-15</code></li>
            <li><code>Перемести «Интервью» в Монтаж</code></li>
          </ul>
          <p className="muted">Обычные команды обрабатываются в этом браузере. Планы не передаются AI-сервисам. Агент не публикует материалы.</p>
        </details>
      </div>}
      <p className="manager-agent-campus-credit">Филиал МГУ в Душанбе · архитектурная иллюстрация</p>
    </main>
  </>;
}
