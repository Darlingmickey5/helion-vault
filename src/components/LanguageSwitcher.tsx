"use client";

import { Globe } from "lucide-react";
import { useLanguage } from "@/src/context/LanguageContext";

export function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="inline-flex items-center rounded border border-[#1C2632] bg-[#0B0F15] p-0.5 font-mono"
      role="group"
      aria-label="Language switch"
    >
      <Globe className="w-3 h-3 text-slate-500 ml-1.5 mr-1 hidden sm:block" />
      {(["en", "es"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase transition-colors ${
            lang === code
              ? "bg-[#172230] text-[#00E599] font-semibold"
              : "text-slate-500 hover:text-slate-200"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}