"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Copy, Trash2, ArrowUpRight, FileText, Upload } from "lucide-react";
import { toast } from "@/lib/notifications";
import { db } from "@/lib/db/database";
import { createPlan, deletePlan, duplicatePlan } from "./repository";
import { seedDemo } from "./demo";
import { formatDate, errorMessage } from "@/lib/labels";
import type { Plan } from "@/lib/schema/plan";
import { WorkspaceHeader } from "@/components/plan/workspace-header";
import { PlanEmblem } from "@/components/plan/plan-emblem";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ImportDialog } from "@/features/import/import-dialog";
import { BackupMenu } from "@/features/backup/backup-menu";
import { Input } from "@/components/ui/input";
import { deadlineInfo, matchesPlan, taskStats, type PlanFilter } from "./productivity";
import { assignmentRows } from "@/features/activists/workload";
import { taskHref } from "@/features/activists/task-assignments";
import { displayDay } from "@/features/editorial/calendar";
import { useLocalDate } from "./use-local-date";
import { ACTIVIST_PREFIX, directoryNames } from "@/features/activists/directory";
import { migrateLegacyPeople } from "@/features/activists/people-repository";
type OverviewLibrary = { plans: Plan[]; onCreate: () => void; creating: boolean };
const overviewPageSize = 5;

const overviewFilters: { value: PlanFilter; label: string }[] = [
  { value: "all", label: "Все планы" },
  { value: "unfinished", label: "Не завершено" },
  { value: "overdue", label: "Просрочено" },
  { value: "upcoming", label: "На 7 дней" },
  { value: "recent", label: "Недавние" },
];

export function Dashboard() {
  return <PlanLibrary />;
}

export function PlanLibrary({ overview }: { overview?: OverviewLibrary }) {
  const router = useRouter();
  const embedded = Boolean(overview);
  const localPlans = useLiveQuery(
    () => embedded ? [] : db.plans.orderBy("updatedAt").reverse().toArray(),
    [embedded],
  );
  const plans = overview?.plans ?? localPlans;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<Plan>();
  const [importing, setImporting] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PlanFilter>("all");
  const [showAll, setShowAll] = useState(false);
  const today = useLocalDate();
  const rosterRows = useLiveQuery(
    () => embedded ? [] : db.settings.filter((row) => row.key.startsWith(ACTIVIST_PREFIX)).toArray(),
    [embedded],
  );
  const rememberedPeople = directoryNames(rosterRows ?? []);

  const visiblePlans = plans?.filter(plan => matchesPlan(plan, query, filter, today));
  const collapsed = embedded && !showAll && (visiblePlans?.length ?? 0) > overviewPageSize;
  const stats = taskStats((plans ?? []).flatMap(p => Object.values(p.tasks)), today);
  const nextDeadline = assignmentRows(plans ?? []).flatMap(row => {
    const { days } = deadlineInfo(row.task, today);
    return days !== undefined && days >= 0 && row.task.deadline ? [{ row, date: row.task.deadline }] : [];
  }).sort((a, b) => a.date.localeCompare(b.date))[0];
  useEffect(() => {
    if (embedded) return;
    void seedDemo().then(() => migrateLegacyPeople()).catch((e) => setError(errorMessage(e)));
  }, [embedded]);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const create = overview?.onCreate ?? (() =>
    void run(async () => {
      const plan = await createPlan();
      router.push(`/plan/${plan.id}`);
    }));
  const importButton = (
    <Button variant="outline" disabled={busy} onClick={() => setImporting(true)}>
      <Upload data-icon="inline-start" />
      Импорт JSON
    </Button>
  );
  const search = <Input type="search" aria-label="Поиск планов" placeholder="План, задача или ответственный…" value={query} onChange={event => setQuery(event.target.value)} />;
  const Container = embedded ? "section" : "main";
  return (
    <>
      {!embedded && <WorkspaceHeader />}
      <Container className={embedded ? "overview-library" : "dashboard"} aria-labelledby={embedded ? "overview-library-title" : undefined}>
        {!embedded && <>
          <section className="dashboard-heading ipos-library-heading" aria-labelledby="dashboard-title">
          <div>
            <h1 id="dashboard-title">Контент-планы</h1>
            <p>Библиотека планов, брифов и задач медиасектора.</p>
          </div>
          <div className="dashboard-actions">
            <BackupMenu />
            <Button asChild variant="outline"><Link href="/activists">Активисты</Link></Button>
            {importButton}
            <Button disabled={busy} onClick={create}>
              <Plus data-icon="inline-start" />
              Новый план
            </Button>
          </div>
        </section>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="library-stats" aria-label="Задачи во всей библиотеке">
          <span>Не завершено <strong>{stats.unfinished}</strong></span>
          <span data-warning={stats.overdue > 0 || undefined}>Просрочено <strong>{stats.overdue}</strong></span>
          <span>В ближайшие 7 дней <strong>{stats.upcoming}</strong></span>
          <span>Готово <strong>{stats.completed}</strong></span>
        </div>
        <div className="library-search" role="search" aria-label="Поиск по библиотеке">
          {search}
          <select aria-label="Фильтр планов" value={filter} onChange={e => setFilter(e.target.value as PlanFilter)}>
            <option value="all">Все планы</option><option value="unfinished">С незавершёнными задачами</option><option value="overdue">С просроченными задачами</option><option value="recent">Изменены за 7 дней</option>
          </select>
          {(query || filter !== "all") && <Button variant="ghost" onClick={() => { setQuery(""); setFilter("all"); }}>Сбросить поиск</Button>}
        </div>
        <details className="activist-directory">
          <summary>
            <span>Имена из назначений</span>
            <small>{rememberedPeople.length} сохранено локально</small>
          </summary>
          <p>Справочник для следующих заданий. Это имена из поручений, а не подтверждённый список активистов. Они остаются здесь даже после завершения задачи.</p>
          {rememberedPeople.length ? (
            <ul aria-label="Сохранённые ответственные">
              {rememberedPeople.map((name) => <li key={name}>{name}</li>)}
            </ul>
          ) : <p>Добавляйте людей в разделе «Активисты». Неоднозначные строки старых заданий остаются текстом до вашей проверки.</p>}
        </details>
        </>}
        <div className="ipos-library-grid">
        <section className="plan-list" aria-label={embedded ? undefined : "Сохранённые планы"}>
          {embedded ? (
            <div className="overview-library-header">
              <div className="overview-library-heading">
                <h2 id="overview-library-title">Сохранённые планы</h2>
                <span role="status" aria-label="Найдено планов">{visiblePlans?.length ?? 0} / {plans?.length ?? 0}</span>
              </div>
              <div className="overview-library-toolbar" role="search" aria-label="Поиск по библиотеке">
                {search}
                <BackupMenu />
                {importButton}
              </div>
              <div className="overview-library-filters" role="group" aria-label="Фильтр планов">
                {overviewFilters.map(({ value, label }) => (
                  <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
                ))}
              </div>
            </div>
          ) : (
          <div className="list-label">
            <h2>
              Найдено планов <span role="status">{visiblePlans?.length ?? "…"} / {plans?.length ?? "…"}</span>
            </h2>
            <span>Обновлены недавно</span>
          </div>
          )}
          {!plans && !error && <Skeleton className="h-28 w-full" />}
          {(collapsed ? visiblePlans?.slice(0, overviewPageSize) : visiblePlans)?.map((plan) => {
            const tasks = Object.values(plan.tasks);
            const done = tasks.filter((task) => task.status === "done").length;
            const overdue = embedded ? taskStats(tasks, today).overdue : 0;
            return (
              <article className="plan-row" key={plan.id}>
                <span className="plan-row-icon" aria-hidden="true">
                  {embedded ? <FileText size={18} /> : <PlanEmblem size={32} />}
                </span>
                <div className="plan-row-content">
                  <Link className="plan-title" href={`/plan/${plan.id}`}>
                    <span>{plan.title}</span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                  {overdue > 0 && <p className="overview-plan-overdue">Просрочено: {overdue}</p>}
                  <div className="plan-row-meta">
                    <time dateTime={plan.updatedAt}>
                      {!embedded && "Обновлён "}{formatDate(plan.updatedAt)}
                    </time>
                    {embedded ? <span>{done} из {tasks.length} готово</span> : <>
                      <span>Задач: {tasks.length}</span>
                      <span>Готово: {done}</span>
                    </>}
                  </div>
                  <p className="plan-row-summary" title={tasks.map(task=>task.title).join(' · ')}>{tasks.length ? tasks.slice(0,2).map(task=>task.title).join(' · ') + (tasks.length>2 ? ` · ещё ${tasks.length-2}` : '') : 'Добавьте первое задание или начните с текста'}</p>
                  <div
                    className="plan-progress"
                    role="progressbar"
                    aria-label={`Готовность ${plan.title}`}
                    aria-valuemin={0}
                    aria-valuemax={Math.max(1, tasks.length)}
                    aria-valuenow={done}
                    aria-valuetext={`${done} из ${tasks.length} задач готово`}
                  >
                    <span
                      style={{
                        width: `${tasks.length ? (done / tasks.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="plan-row-actions">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Дублировать ${plan.title}`}
                    title="Дублировать план"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await duplicatePlan(plan);
                        toast.success("Копия создана");
                      })
                    }
                  >
                    <Copy />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Удалить ${plan.title}`}
                    title="Удалить план"
                    disabled={busy}
                    onClick={() => setDeleting(plan)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </article>
            );
          })}
          {collapsed && <div className="overview-library-more"><Button type="button" variant="outline" onClick={() => setShowAll(true)}>Показать все планы ({visiblePlans?.length})</Button></div>}
          {Boolean(plans?.length) && visiblePlans?.length === 0 && <div className="search-empty" role="status"><p>Планы не найдены. Измените запрос или фильтр.</p><Button variant="ghost" onClick={() => { setQuery(""); setFilter("all"); }}>Сбросить поиск</Button></div>}
          {plans?.length === 0 && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <PlanEmblem size={40} />
                </EmptyMedia>
                <EmptyTitle>Начните с первого плана</EmptyTitle>
                <EmptyDescription>
                  Добавьте задачи, тексты и референсы. Всё автоматически
                  сохранится в этом браузере.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button disabled={busy || overview?.creating} onClick={create}>
                  <Plus data-icon="inline-start" />
                  Новый план
                </Button>
              </EmptyContent>
            </Empty>
          )}
        </section>
        {!embedded && <aside className="ipos-panel">
          <header><h2>Ближайший срок</h2><Link href="/calendar">Календарь</Link></header>
          {nextDeadline ? (
            <ul className="ipos-rows ipos-releases">
              <li><Link href={taskHref(nextDeadline.row.planId, nextDeadline.row.task.id)}>
                <time dateTime={nextDeadline.date}>{displayDay(nextDeadline.date)}</time>
                <span className="ipos-row-text"><strong>{nextDeadline.row.task.title || "Задача без названия"}</strong><small>{nextDeadline.row.planTitle}</small></span>
              </Link></li>
            </ul>
          ) : <p className="ipos-empty-copy">Предстоящих сроков пока нет.</p>}
          <p className="ipos-empty-copy"><Link href="/activists/workload">Нагрузка команды</Link></p>
        </aside>}
        </div>
        {!embedded && <footer className="dashboard-footer">
          <p>
            Планы сохраняются в этом браузере. «Резервная копия» скачивает всю библиотеку с историей. Перед копированием дождитесь сохранения в открытых вкладках.
          </p>
        </footer>}
      </Container>
      {deleting && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !busy) setDeleting(undefined);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                <Trash2 aria-hidden="true" />
                Удалить план?
              </DialogTitle>
              <DialogDescription>
                «{deleting.title}» и его локальная история будут удалены из
                этого браузера.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => setDeleting(undefined)}
              >
                Отмена
              </Button>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await deletePlan(deleting.id);
                    setDeleting(undefined);
                    toast.success("План удалён");
                  })
                }
              >
                Удалить план
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {importing && (
        <ImportDialog
          onClose={() => setImporting(false)}
          onConfirm={async (data) => {
            const plan = await createPlan(data, "PLAN_IMPORTED");
            router.push(`/plan/${plan.id}`);
          }}
        />
      )}
    </>
  );
}
