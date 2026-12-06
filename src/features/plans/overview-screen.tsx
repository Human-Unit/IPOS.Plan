"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, ClipboardList, Clock3, History, Plus, Send } from "lucide-react";
import { WorkspaceHeader } from "@/components/plan/workspace-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { assignmentRows, type AssignmentRow } from "@/features/activists/workload";
import { taskHref } from "@/features/activists/task-assignments";
import { displayDay, displayFullDay } from "@/features/editorial/calendar";
import { useEditorialPlans } from "@/features/editorial/use-editorial-plans";
import { statusLabels, errorMessage, formatDate } from "@/lib/labels";
import type { Plan } from "@/lib/schema/plan";
import { PlanLibrary } from "./dashboard";
import { createPlan } from "./repository";
import { deadlineInfo, taskStats } from "./productivity";
import { useLocalDate } from "./use-local-date";

function Queue({ rows, today }: { rows: AssignmentRow[]; today: string }) {
  return rows.length ? (
    <ul className="ipos-rows">
      {rows.map(({ planId, planTitle, task }) => {
        const deadline = deadlineInfo(task, today);
        return (
          <li key={`${planId}/${task.id}`}>
            <Link href={taskHref(planId, task.id)}>
              <span className="ipos-row-icon"><ClipboardList size={17} aria-hidden="true" /></span>
              <span className="ipos-row-text"><strong>{task.title || "Задача без названия"}</strong><small>{planTitle}</small></span>
              <span className="ipos-status" data-tone={deadline.kind === "overdue" ? "overdue" : task.status}>
                <span>{deadline.kind === "overdue" ? deadline.label : statusLabels[task.status]}</span>
                {deadline.days !== undefined && deadline.days >= 0 && deadline.days <= 7 && (
                  <time dateTime={task.deadline}>{deadline.label}</time>
                )}
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  ) : <p className="ipos-empty-copy">Задач к сроку или на проверке пока нет.</p>;
}

function FeaturedPlan({ plan }: { plan: Plan }) {
  const tasks = Object.values(plan.tasks).filter(task => task.status !== "cancelled");
  const done = tasks.filter(task => task.status === "done").length;
  const nextTask = tasks.find(task => task.status !== "done" && task.title.trim());
  return (
    <Link className="ipos-featured-plan" href={`/plan/${encodeURIComponent(plan.id)}`} aria-label={`Открыть последний изменённый план «${plan.title}»`}>
      <h2>{plan.title}</h2>
      {nextTask && <p>{nextTask.title}</p>}
      <div className="ipos-featured-edited">
        <History size={16} aria-hidden="true" />
        <span>Обновлён <time dateTime={plan.updatedAt}>{formatDate(plan.updatedAt)}</time></span>
      </div>
      <div className="ipos-featured-footer">
        <span>
          {tasks.length > 0 && <progress max={tasks.length} value={done} aria-label="Готовность плана" />}
          {tasks.length ? `${done} из ${tasks.length} готово` : "Пока без задач"}
        </span>
        <span>Открыть <ArrowUpRight size={17} aria-hidden="true" /></span>
      </div>
    </Link>
  );
}

export function OverviewScreen() {
  const data = useEditorialPlans();
  const today = useLocalDate();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const plans = data?.plans ?? [];
  const rows = assignmentRows(plans);
  const stats = taskStats(rows.map(row => row.task), today);
  const review = rows.filter(row => row.task.status === "review").length;
  const priorities = rows
    .map(row => ({ row, days: deadlineInfo(row.task, today).days }))
    .filter(({ row, days }) => row.task.status === "review" || (days !== undefined && days <= 7))
    .sort((a, b) => (a.days ?? Infinity) - (b.days ?? Infinity))
    .slice(0, 6).map(({ row }) => row);
  const releases = rows
    .flatMap(row => {
      const day = row.editorial?.publicationDate;
      return day && today && day >= today && row.task.status !== "cancelled" && row.editorial?.stage !== "published" ? [{ row, day }] : [];
    })
    .sort((a, b) => a.day.localeCompare(b.day)).slice(0, 3);
  const counts = [
    { title: "Не завершено", value: stats.unfinished, icon: ClipboardList, href: "/board" },
    { title: "Просрочено", value: stats.overdue, icon: Clock3, href: "/analytics#analytics-overdue-title", warning: stats.overdue > 0 },
    { title: "В ближайшие 7 дней", value: stats.upcoming, icon: CalendarDays, href: "#overview-attention" },
    { title: "На проверке", value: review, icon: CheckCircle2, href: "/board#stage-review" },
  ];

  async function create() {
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const plan = await createPlan();
      router.push(`/plan/${encodeURIComponent(plan.id)}`);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <WorkspaceHeader />
      <main className="ipos-overview">
        <section className="ipos-overview-banner" aria-labelledby="overview-title">
          <figure className="ipos-overview-campus">
            <Image src="/brand/campus-dushanbe.webp" alt="" fill sizes="(max-width: 760px) 100vw, 57vw" preload />
            <figcaption>Филиал МГУ в Душанбе · Иллюстрация</figcaption>
          </figure>
          <div className="ipos-overview-inner">
            <div className="ipos-overview-copy">
              <h1 id="overview-title">Обзор медиасектора</h1>
              <p>Контент-планы, брифы и задачи студенческого совета.</p>
              <div className="ipos-actions">
                <Button onClick={() => void create()} disabled={creating}><Plus aria-hidden="true" />{creating ? "Создаём…" : "Новый план"}</Button>
                <Button asChild variant="outline"><Link href="/agent"><Send aria-hidden="true" />Открыть агент</Link></Button>
              </div>
            </div>
            {plans[0] && <FeaturedPlan plan={plans[0]} />}
          </div>
        </section>
        <div className="ipos-page ipos-overview-content">
          {(error || data?.error) && <p className="ipos-notice" role="alert">{error || data?.error}</p>}
          {!data ? <Skeleton className="h-32 w-full" aria-label="Загружаем обзор" /> : !data.error && (
            <>
              <section className="ipos-overview-counts" aria-label="Состояние работы">
                {counts.map(({ title, value, icon: Icon, href, warning }) => (
                  <Link href={href} key={title} data-warning={warning || undefined}>
                    <Icon size={17} aria-hidden="true" />
                    <strong>{value}</strong><span>{title}</span>
                  </Link>
                ))}
              </section>
              <div className="ipos-dashboard-grid">
                <PlanLibrary overview={{ plans, onCreate: () => void create(), creating }} />
                <aside className="ipos-dashboard-rail" aria-label="Сроки и публикации">
                  <section className="ipos-panel" id="overview-attention" tabIndex={-1}>
                    <header>
                      <div><h2>Требуют внимания</h2>{today && <time className="ipos-queue-date" dateTime={today}>{displayFullDay(today)}</time>}</div>
                      <Link href="/board">Доска <ArrowRight size={15} aria-hidden="true" /></Link>
                    </header>
                    <Queue rows={priorities} today={today} />
                  </section>
                  <section className="ipos-panel">
                    <header><h2>Ближайшие публикации</h2><Link href="/calendar" aria-label="Открыть календарь"><CalendarDays size={18} aria-hidden="true" /></Link></header>
                    {releases.length ? <ul className="ipos-rows ipos-releases">
                      {releases.map(({ row, day }) => (
                        <li key={`${row.planId}/${row.task.id}`}><Link href={taskHref(row.planId, row.task.id)}>
                          <time dateTime={day}>{displayDay(day)}</time>
                          <span className="ipos-row-text"><strong>{row.task.title || "Задача без названия"}</strong><small>{row.planTitle}</small></span>
                        </Link></li>
                      ))}
                    </ul> : <p className="ipos-empty-copy">Плановых публикаций пока нет. Дату можно указать в свойствах задачи.</p>}
                  </section>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
