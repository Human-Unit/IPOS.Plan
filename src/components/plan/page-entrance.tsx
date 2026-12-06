"use client";

import { animate } from "motion/mini";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";

export function PageEntrance({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const scope = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = scope.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!container || reducedMotion.matches) return;

    let observer: MutationObserver | undefined;
    let stopAnimation: (() => void) | undefined;

    function revealPage() {
      const content = container?.querySelector<HTMLElement>("main:not(.ipos-route-loading):not(:has(> [data-slot='skeleton']))");
      if (!content) return false;
      observer?.disconnect();
      if (reducedMotion.matches) return true;

      const originalOpacity = content.style.opacity;
      const animation = animate(content, { opacity: [0.84, 1] }, {
        duration: 0.22,
        ease: [0.16, 1, 0.3, 1],
        onComplete: () => {
          content.style.opacity = originalOpacity;
          stopAnimation = undefined;
        },
      });
      stopAnimation = () => {
        animation.cancel();
        content.style.opacity = originalOpacity;
      };
      return true;
    }

    if (!revealPage()) {
      observer = new MutationObserver(revealPage);
      observer.observe(container, { childList: true, subtree: true });
    }

    const onPreferenceChange = () => {
      if (reducedMotion.matches) stopAnimation?.();
    };
    reducedMotion.addEventListener("change", onPreferenceChange);
    return () => {
      observer?.disconnect();
      stopAnimation?.();
      reducedMotion.removeEventListener("change", onPreferenceChange);
    };
  }, [pathname]);

  return <div className="ipos-entrance-scope" ref={scope}>{children}</div>;
}
