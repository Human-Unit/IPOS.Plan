"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ThemeControl } from "@/components/theme/theme-control";

const editorial = [
  ["/board", "Доска"],
  ["/calendar", "Календарь"],
  ["/analytics", "Аналитика"],
] as const;

export function WorkspaceHeader({ compact = false }: { compact?: boolean }) {
  const path = usePathname() ?? "";
  const inEditorial = editorial.some(([href]) => href === path);
  const links = [
    ["/dashboard", "Обзор", path === "/dashboard"],
    ["/agent", "Агент", path === "/agent"],
    ["/", "Планы", path === "/" || path.startsWith("/plan/")],
    ["/board", "Редакция", inEditorial],
    ["/activists", "Команда", path.startsWith("/activists")],
    ["/admin", "Админка", path.startsWith("/admin")],
  ] as const;
  return (
    <>
      <header className={`ipos-header${compact ? " ipos-header-compact" : ""}`}>
        <Link className="ipos-identity" href="/dashboard">
          <Image src="/brand/student-council-emblem.svg" alt="" width={34} height={42} unoptimized />
          <span><strong>IPOS<span>.</span>Plan</strong><small>Студенческий совет · МГУ в Душанбе</small></span>
        </Link>
        {!compact && (
          <nav className="ipos-navigation" aria-label="Рабочее пространство">
            {links.map(([href, label, active]) => <Link key={href} href={href} aria-current={active ? "page" : undefined}>{label}</Link>)}
          </nav>
        )}
        <ThemeControl />
      </header>
      {!compact && inEditorial && (
        <nav className="ipos-editorial-nav" aria-label="Редакция">
          {editorial.map(([href, label]) => <Link key={href} href={href} aria-current={href === path ? "page" : undefined}>{label}</Link>)}
        </nav>
      )}
    </>
  );
}
