"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { ThemeSwitcher } from "@/src/components/ThemeSwitcher";
import { LanguageSwitcher } from "@/src/components/LanguageSwitcher";
import { useLanguage } from "@/src/context/LanguageContext";

export default function LoginPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const es = lang === "es";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (es ? "Correo o contraseña inválidos." : "Invalid email or password."));
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(es ? "Error de red. Intenta de nuevo." : "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-100">
      <header className="h-14 border-b border-[#1C2632] bg-[#05070A]/90 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-2">
        <Link href="/" className="inline-flex items-center gap-2 font-mono text-xs text-slate-400 hover:text-slate-100">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>helion<span className="text-[#00E599]">.vault</span></span>
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeSwitcher compact />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 sm:p-8 space-y-6 terminal-frame-glow">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#00E599]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>auth.session_signin</span>
            </div>
            <h1 className="text-2xl font-semibold text-slate-50">
              {es ? "Bienvenido de nuevo" : "Welcome back"}
            </h1>
            <p className="text-xs text-slate-400">
              {es
                ? "Inicia sesión con tu cuenta de inversionista o administrador."
                : "Sign in with your Helion Vault investor or admin credentials."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block font-mono text-[11px] text-slate-400">
                {es ? "Correo electrónico" : "Email address"}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-md border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[#00E599] outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-mono text-[11px] text-slate-400">
                {es ? "Contraseña" : "Password"}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-md border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[#00E599] outline-none"
              />
            </div>

            {error && (
              <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 font-mono">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#00E599] text-[#05070A] hover:bg-[#33ECB0] disabled:opacity-60 py-2.5 font-mono text-xs font-semibold transition-colors"
            >
              {loading ? (es ? "Ingresando..." : "Signing in...") : (es ? "Iniciar sesión" : "Sign in")}
              {!loading && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </form>

          <p className="text-center text-xs text-slate-400 font-mono">
            {es ? "¿Nuevo en Helion Vault?" : "New to Helion Vault?"}{" "}
            <Link href="/register" className="text-[#00E599] hover:underline">
              {es ? "Crear cuenta" : "Create account"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}