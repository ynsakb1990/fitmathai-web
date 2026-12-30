"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Calculator,
  Dumbbell,
  Menu,
  Moon,
  Sun,
  Utensils,
  X,
} from "lucide-react";

interface NavbarProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  hasResults: boolean;
  recipeCount: number;
}

export function FitmathLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 shadow-[0_4px_14px_rgba(5,150,105,0.35)] ring-1 ring-white/20">
        <svg
          viewBox="0 0 36 36"
          className="h-6 w-6 text-white"
          fill="none"
          aria-hidden="true"
        >
          {/* Bilimsel kalkan & Sigma/Nabız birleşimi */}
          <path
            d="M18 3.5L30 8.5V17.5C30 24.4 24.9 30.2 18 32.5C11.1 30.2 6 24.4 6 17.5V8.5L18 3.5Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
            fill="rgba(255,255,255,0.1)"
          />
          <path
            d="M11.5 18.5H14.5L16.5 13L19.5 23L21.5 18.5H24.5"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="leading-none">
        <div className="flex items-center gap-1.5">
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-white">
            FITMATH
          </span>
          <span className="rounded-md bg-emerald-500/20 border border-emerald-400/40 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300">
            AI
          </span>
        </div>
        {!compact && (
          <div className="text-[10px] font-medium tracking-wide text-slate-400 mt-0.5">
            TÜBİTAK 2204-A · Beslenme &amp; Spor Matematiği
          </div>
        )}
      </div>
    </div>
  );
}

export function Navbar({
  darkMode,
  onToggleDarkMode,
  hasResults,
  recipeCount,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "#profil", label: "Profil", icon: Calculator, always: true },
    { href: "#beslenme", label: "5 Öğün Plan", icon: Utensils, always: false },
    { href: "#spor", label: "Egzersiz", icon: Dumbbell, always: false },
    { href: "#arastirma", label: "Araştırma", icon: BarChart3, always: true },
  ].filter((item) => item.always || hasResults);

  return (
    <nav
      aria-label="Ana gezinme"
      className="no-print sticky top-0 z-40 w-full bg-[#0B1324]/95 backdrop-blur-md border-b border-white/10 text-white shadow-sm"
    >
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <a
          href="#ust"
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-xl"
        >
          <FitmathLogo />
        </a>

        {/* Masaüstü Menü */}
        <div className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition"
              >
                <Icon className="h-3.5 w-3.5 text-emerald-400" />
                {item.label}
              </a>
            );
          })}
        </div>

        {/* Sağ Aksiyonlar */}
        <div className="flex items-center gap-2">
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-[11px] font-semibold text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {recipeCount} Tarif Havuzu
          </span>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? "Açık temaya geç" : "Karanlık temaya geç"}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 text-xs font-semibold text-slate-100 transition"
          >
            {darkMode ? (
              <>
                <Sun className="h-4 w-4 text-amber-300" />
                <span className="hidden sm:inline">Açık</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-emerald-300" />
                <span className="hidden sm:inline">Koyu</span>
              </>
            )}
          </button>

          {/* Mobil Menü Butonu */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Menüyü kapat" : "Menüyü aç"}
            className="md:hidden inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white transition"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobil Gezinme Çekmecesi */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0F172A] px-4 py-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-100 hover:bg-white/10 transition"
              >
                <Icon className="h-4 w-4 text-emerald-400" />
                {item.label}
              </a>
            );
          })}
          <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-400 px-2">
            <span>{recipeCount} Doğrulanmış Tarif Havuzu</span>
            <span className="text-emerald-400 font-semibold">TÜBİTAK 2204-A</span>
          </div>
        </div>
      )}
    </nav>
  );
}
