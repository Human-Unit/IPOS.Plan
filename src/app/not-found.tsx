import Link from "next/link";
import { WorkspaceHeader } from "@/components/plan/workspace-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <WorkspaceHeader />
      <main className="ipos-page">
        <section className="viewer-error ipos-recovery" aria-labelledby="not-found-title">
          <h1 id="not-found-title">Страница не найдена</h1>
          <p>Проверьте адрес или вернитесь к обзору медиасектора.</p>
          <Button asChild><Link href="/dashboard">К обзору</Link></Button>
        </section>
      </main>
    </>
  );
}
