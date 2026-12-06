"use client";
import { Button } from "@/components/ui/button";
import { WorkspaceHeader } from "@/components/plan/workspace-header";
import Link from "next/link";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <>
      <WorkspaceHeader />
      <main className="ipos-page">
        <div className="viewer-error ipos-recovery">
          <h1>Не удалось открыть приложение</h1>
          <p>Проверьте, разрешено ли хранение данных в браузере, и повторите попытку.</p>
          <div className="ipos-actions">
            <Button onClick={reset}>Повторить</Button>
            <Button variant="outline" asChild><Link href="/dashboard">К обзору</Link></Button>
          </div>
        </div>
      </main>
    </>
  );
}
