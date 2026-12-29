"use client";

import { TerminalTheme, useTheme } from "@/src/context/ThemeContext";

const OPTIONS: { id: TerminalTheme; label: string; dot: string }[] = [
  { id: "mono", label: "B&W", dot: "bg-white" },
  { id: "green", label: "GRN", dot: "bg-[#00E599]" },
  { id: "amber", label: "AMB", dot: "bg-[#FFB000]" },
];

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="inline-flex items-center rounded border border-[#1C2632] bg-[#0B0F15] p-0.5 font-mono"
      role="group"
      aria-label="Color theme switcher"
    >
      {OPTIONS.map((opt) => {
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setTheme(opt.id)}
            title={`Switch to ${opt.label} terminal mode`}
            className={`inline-flex items-center gap-1 rounded transition-colors whitespace-nowrap ${
              compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[10px]"
            } ${
              active
                ? "bg-[#172230] text-[#00E599] font-semibold"
                : "text-slate-500 hover:text-slate-200"
            }`}
          >
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${opt.dot}`} />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
