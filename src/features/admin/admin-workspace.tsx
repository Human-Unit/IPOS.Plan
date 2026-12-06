"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowUpRight, FilePlus2, FileText, LogOut } from "lucide-react";
import { db } from "@/lib/db/database";
import { createPlan } from "@/features/plans/repository";
import { WorkspaceHeader } from "@/components/plan/workspace-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { matchesPlan } from "@/features/plans/productivity";

export function AdminWorkspace() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const library = useLiveQuery(async () => {
    try {
      return { plans: await db.plans.orderBy("updatedAt").reverse().toArray(), error: "" };
    } catch {
      return { plans: [], error: "Не удалось открыть локальную библиотеку." };
    }
  });
  const plans = library?.plans;
  const visible = plans?.filter(plan => matchesPlan(plan, query, "all", ""));

  async function create() {
    setError(""); setBusy(true);
    try {
      const plan = await createPlan();
      router.push("/plan/" + encodeURIComponent(plan.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось создать план.");
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/session", { method: "DELETE" });
      if (!response.ok) throw new Error("Не удалось выйти.");
      router.replace("/admin/login");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось выйти.");
      setBusy(false);
    }
  }

  return <>
    <WorkspaceHeader />
    <main className="admin-workspace">
      <div className="admin-workspace-head">
        <div>
          <h1>Мои планы</h1>
          <p>Создавайте контент-планы и работайте над ними в редакторе IPOS.Plan.</p>
        </div>
        <div className="ipos-actions">
        <Button type="button" variant="outline" disabled={busy} onClick={() => void logout()}>
          <LogOut data-icon="inline-start" /> Выйти
        </Button>
        <Button disabled={busy} onClick={() => void create()}>
          <FilePlus2 data-icon="inline-start" /> Новый план
        </Button>
        </div>
      </div>
      <p className="admin-storage-note">Сейчас редактор сохраняет планы локально в этом браузере. Для работы с теми же черновиками на других устройствах понадобится облачная синхронизация.</p>
      {(error || library?.error) && <p role="alert" className="admin-error">{error || library?.error}</p>}
      <section className="admin-plan-panel" aria-label="Планы в этом браузере">
        <div className="admin-plan-panel-head">
          <h2>Сохранённые планы</h2>
          <span role="status">{visible?.length ?? "…"}</span>
        </div>
        <div className="admin-search"><Input type="search" aria-label="Поиск планов" placeholder="План, задача или ответственный…" value={query} onChange={event => setQuery(event.target.value)} /></div>
        {!library?.error && plans?.length === 0 && <div className="admin-empty">
          <FileText size={26} aria-hidden="true" />
          <h3>Пока нет планов</h3>
          <p>Создайте первый контент-план — он сразу откроется в редакторе.</p>
          <Button disabled={busy} onClick={() => void create()}>Создать план</Button>
        </div>}
        {!!plans?.length && visible?.length === 0 && <p className="admin-empty">Планы не найдены. Измените запрос.</p>}
        {visible?.map(plan => <Link className="admin-plan-row" href={`/plan/${encodeURIComponent(plan.id)}`} key={plan.id}>
          <span className="admin-plan-icon"><FileText aria-hidden="true" size={19} /></span>
          <span className="admin-plan-info">
            <strong>{plan.title}</strong>
            <small>{Object.keys(plan.tasks).length} задач · Изменён {new Date(plan.updatedAt).toLocaleDateString("ru-RU")}</small>
          </span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>)}
      </section>
      <p className="admin-return"><Link href="/">← Вернуться на главную</Link></p>
    </main>
  </>;
}
