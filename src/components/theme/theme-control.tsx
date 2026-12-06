"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeControl() {
  const { setTheme, resolvedTheme } = useTheme();
  return (
    <div className="ipos-theme-switch" role="group" aria-label="Оформление">
      <button type="button" aria-label="Светлая тема" aria-pressed={resolvedTheme === "light"} onClick={() => setTheme("light")}>
        <Sun size={17} aria-hidden="true" />
      </button>
      <button type="button" aria-label="Тёмная тема" aria-pressed={resolvedTheme === "dark"} onClick={() => setTheme("dark")}>
        <Moon size={17} aria-hidden="true" />
      </button>
    </div>
  );
}
