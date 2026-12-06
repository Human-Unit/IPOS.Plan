"use client";

import Link, { useLinkStatus } from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ThemeControl } from "@/components/theme/theme-control";

const editorial = [
  ["/board", "Доска"],
  ["/calendar", "Календарь"],
  ["/analytics", "Аналитика"],
] as const;

function PendingPageFeedback() {
  const { pending } = useLinkStatus();
  return pending ? createPortal(
    <div className="ipos-route-progress" role="status"><span className="sr-only">Загрузка страницы…</span></div>,
    document.body,
  ) : null;
}

type PillBounds = { x: number; y: number; width: number; height: number };
type NavPosition = PillBounds & { owner: object; href: string | null; viewport: number };

// Route layouts can mount a new header. Retain the outgoing pill's geometry only.
let lastPosition: NavPosition | undefined;

function relativeBounds(node: HTMLElement, nav: HTMLElement): PillBounds {
  const rect = node.getBoundingClientRect();
  const container = nav.getBoundingClientRect();
  return {
    x: rect.left - container.left - nav.clientLeft,
    y: rect.top - container.top - nav.clientTop,
    width: rect.width,
    height: rect.height,
  };
}

export function WorkspaceHeader({ compact = false }: { compact?: boolean }) {
  const path = usePathname() ?? "";
  const navigation = useRef<HTMLElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const inEditorial = editorial.some(([href]) => href === path);
  const links = [
    ["/dashboard", "Обзор", path === "/dashboard"],
    ["/agent", "Агент", path === "/agent"],
    ["/", "Планы", path === "/" || path.startsWith("/plan/")],
    ["/board", "Редакция", inEditorial],
    ["/activists", "Команда", path.startsWith("/activists")],
    ["/admin", "Админка", path.startsWith("/admin")],
  ] as const;

  useLayoutEffect(() => {
    const nav = navigation.current;
    const pill = indicator.current;
    const active = nav?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!nav || !pill || !active) {
      nav?.removeAttribute("data-indicator");
      lastPosition = undefined;
      return;
    }

    const owner = {};
    const href = active.getAttribute("href");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let motion: Animation | undefined;
    let measured: NavPosition | undefined;

    function positionIndicator(play = false) {
      if (!nav || !pill || !active) return;
      const next = { ...relativeBounds(active, nav), owner, href, viewport: window.innerWidth };
      if (!next.width || !next.height) return;
      if (measured && measured.x === next.x && measured.y === next.y && measured.width === next.width && measured.height === next.height && measured.viewport === next.viewport) return;

      const from = lastPosition;
      motion?.cancel();
      pill.style.left = `${next.x}px`;
      pill.style.top = `${next.y}px`;
      pill.style.width = `${next.width}px`;
      pill.style.height = `${next.height}px`;
      nav.setAttribute("data-indicator", "");
      measured = next;
      lastPosition = next;

      if (play && from && from.href !== href && from.viewport === next.viewport && !reduced.matches && typeof pill.animate === "function") {
        motion = pill.animate([
          { transform: `translate(${from.x - next.x}px, ${from.y - next.y}px) scale(${from.width / next.width}, ${from.height / next.height})` },
          { transform: "none" },
        ], { duration: 250, easing: "cubic-bezier(.16, 1, .3, 1)" });
      }
    }

    positionIndicator(true);
    const observer = new ResizeObserver(() => positionIndicator());
    observer.observe(nav);
    observer.observe(active);
    const stopMotion = () => motion?.cancel();
    reduced.addEventListener("change", stopMotion);
    return () => {
      if (lastPosition?.owner === owner && motion?.playState === "running" && nav.isConnected) {
        lastPosition = { ...lastPosition, ...relativeBounds(pill, nav) };
      }
      stopMotion();
      observer.disconnect();
      reduced.removeEventListener("change", stopMotion);
    };
  }, [path, compact]);

  return (
    <>
      <header className={`ipos-header${compact ? " ipos-header-compact" : ""}`}>
        <Link className="ipos-identity" href="/dashboard">
          <Image src="/brand/student-council-emblem.svg" alt="" width={34} height={42} unoptimized />
          <span><strong>IPOS<span>.</span>Plan</strong><small>Студенческий совет · МГУ в Душанбе</small></span>
          <PendingPageFeedback />
        </Link>
        {!compact && (
          <nav className="ipos-navigation" ref={navigation} aria-label="Рабочее пространство">
            <span className="ipos-nav-indicator" ref={indicator} aria-hidden="true" />
            {links.map(([href, label, active]) => <Link key={href} href={href} aria-current={active ? "page" : undefined}>{label}<PendingPageFeedback /></Link>)}
          </nav>
        )}
        <ThemeControl />
      </header>
      {!compact && inEditorial && (
        <nav className="ipos-editorial-nav" aria-label="Редакция">
          {editorial.map(([href, label]) => <Link key={href} href={href} aria-current={href === path ? "page" : undefined}>{label}<PendingPageFeedback /></Link>)}
        </nav>
      )}
    </>
  );
}
