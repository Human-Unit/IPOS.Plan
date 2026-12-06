import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { isAdmin, isAdminConfigured } from "@/lib/admin/auth";
import { AdminLogin } from "@/features/admin/admin-login";
import { WorkspaceHeader } from "@/components/plan/workspace-header";

export const dynamic = "force-dynamic";
export const metadata = { title: "Вход в админку · IPOS.Plan", robots: { index: false, follow: false } };

export default async function Page() {
  if (await isAdmin()) redirect("/admin");
  return (
    <>
      <WorkspaceHeader compact />
      <main className="admin-auth-shell">
      <div className="admin-auth-card">
        <Link href="/" className="admin-back-link">← К контент-планам</Link>
        <h1>Вход в админку</h1>
        <p>Пароль защищает доступ к админке. Черновики планов остаются в этом браузере.</p>
        {isAdminConfigured()
          ? <AdminLogin />
          : <section className="admin-config-notice" aria-labelledby="admin-config-title">
              <h2 id="admin-config-title">Вход администратора ещё не настроен</h2>
              <p>Если вы открыли сайт по общей ссылке, попросите владельца сайта включить вход.</p>
              <details>
                <summary>Настройка сервера</summary>
                <p>Для локального запуска выполните <code>npm run setup:admin</code> и перезапустите сервер. На хостинге задайте <code>IPOS_ADMIN_PASSWORD</code> и <code>IPOS_ADMIN_SESSION_SECRET</code> в окружении сервера.</p>
              </details>
            </section>}
      </div>
      <figure className="ipos-login-campus">
        <Image src="/brand/campus-dushanbe.webp" alt="" fill sizes="(max-width: 760px) 100vw, 480px" />
        <figcaption>Филиал МГУ в Душанбе<small>Иллюстрация</small></figcaption>
      </figure>
      </main>
    </>
  );
}
