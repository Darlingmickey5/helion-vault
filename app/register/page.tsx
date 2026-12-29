"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { ThemeSwitcher } from "@/src/components/ThemeSwitcher";
import { LanguageSwitcher } from "@/src/components/LanguageSwitcher";
import { useLanguage } from "@/src/context/LanguageContext";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLanguage();
  const es = lang === "es";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) setReferralCode(ref.trim().toUpperCase());
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 12) {
      setError(es ? "La contraseña debe tener al menos 12 caracteres." : "Password must be at least 12 characters.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          referralCode: referralCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (es ? "No se pudo crear la cuenta." : "Unable to create account."));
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
    <div className="w-full max-w-md rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 sm:p-8 space-y-6 terminal-frame-glow">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#00E599]">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{es ? "auth.crear_cuenta · inicia en $0.00" : "auth.create_account · starts at $0.00"}</span>
        </div>
        <h1 className="text-2xl font-semibold text-slate-50">
          {es ? "Crea tu cuenta" : "Create your vault account"}
        </h1>
        <p className="text-xs text-slate-400">
          {es
            ? "Cada cuenta nueva recibe un libro contable aislado en Neon con saldo inicial de $0.00."
            : "Every new investor receives an isolated Neon ledger starting at $0.00."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block font-mono text-[11px] text-slate-400">
            {es ? "Nombre completo" : "Full name"}
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Morgan"
            className="w-full rounded-md border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[#00E599] outline-none"
          />
        </div>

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
            {es ? "Contraseña" : "Password"}{" "}
            <span className="text-slate-600">({es ? "mín 12 caracteres" : "min 12 characters"})</span>
          </label>
          <input
            type="password"
            required
            minLength={12}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={es ? "Al menos 12 caracteres" : "At least 12 characters"}
            className="w-full rounded-md border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[#00E599] outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block font-mono text-[11px] text-slate-400">
            {es ? "Código de referido" : "Referral code"}{" "}
            <span className="text-slate-600">({es ? "opcional" : "optional"})</span>
          </label>
          <input
            type="text"
            value={referralCode}
            onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
            placeholder="HLN-XXXXXX"
            className="w-full rounded-md border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 font-mono text-xs text-[#00E599] placeholder:text-slate-600 focus:border-[#00E599] outline-none"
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
          {loading ? (es ? "Creando cuenta..." : "Creating account...") : (es ? "Crear cuenta" : "Create account")}
          {!loading && <ArrowRight className="w-3.5 h-3.5" />}
        </button>
      </form>

      <p className="text-center text-xs text-slate-400 font-mono">
        {es ? "¿Ya tienes cuenta?" : "Already have an account?"}{" "}
        <Link href="/login" className="text-[#00E599] hover:underline">
          {es ? "Iniciar sesión" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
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
        <Suspense fallback={<div className="font-mono text-xs text-slate-500">Loading...</div>}>
          <RegisterForm />
        </Suspense>
      </main>
    </div>
  );
}