"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  Bot,
  Layers,
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { WysbryxLogo } from "@/components/ui/WysbryxLogo";
import { useTourStore } from "@/lib/tour/store";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function WorldSelectionLandingPage() {
  const startTour = useTourStore((s) => s.startTour);

  return (
    <div className="min-h-screen -mb-24 bg-background dark:bg-neutral-950 text-neutral-900 dark:text-white relative overflow-hidden flex flex-col justify-between font-sans selection:bg-amber-500 selection:text-white">

      {/* Top Header Navigation */}
      <header className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 py-4 sm:py-8 flex items-center justify-between">
        <Link href="/">
          <WysbryxLogo height={36} />
        </Link>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-mono bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-white/[0.08] text-neutral-700 dark:text-neutral-300">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" /> Demo workspace
          </span>
          <ThemeToggle />
        </div>
      </header>

      {/* Hero Content Section */}
      <main className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-12 flex-1 flex flex-col justify-center items-center text-center">

        {/* Hero Title */}
        <motion.h1
          data-tour="welcome-hero"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-neutral-900 dark:text-white leading-[1.15] max-w-5xl"
        >
          Fair reviews for engineers
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-4 sm:mt-6 text-base sm:text-xl text-neutral-700 dark:text-neutral-400 max-w-2xl font-normal leading-relaxed"
        >
          Run a quick AI skills evaluation, or open the full ledger with weighted scores and history.
        </motion.p>

        <button
          type="button"
          onClick={startTour}
          className="mt-5 min-h-11 px-3 text-base font-semibold text-primary underline underline-offset-4"
        >
          Take the guided tour
        </button>

        {/* Two World Cards Container */}
        <div className="mt-8 sm:mt-14 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8 w-full max-w-5xl text-left">
          
          {/* WORLD 1: Wysbryx AI Evaluation */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            whileHover={{ scale: 1.02 }}
            className="group relative p-5 sm:p-8 rounded-3xl bg-white/90 dark:bg-neutral-900/80 border border-neutral-200 dark:border-white/[0.08] hover:border-amber-500/50 backdrop-blur-2xl transition-all duration-500 shadow-xl shadow-stone-900/5 dark:shadow-2xl flex flex-col justify-between overflow-hidden"
          >
            {/* Glowing Card Border Gradient */}

            <div>
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:bg-amber-500 group-hover:text-white transition-colors duration-300 shadow-lg shadow-amber-500/10 shrink-0">
                  <Bot className="w-5 h-5 sm:w-7 sm:h-7" />
                </div>
              </div>

              <h2 className="text-xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                Wysbryx AI Evaluation
              </h2>
              <p className="mt-2 text-base text-neutral-700 dark:text-neutral-400 leading-relaxed font-sans">
                Match evaluators to a candidate and score six AI skills with a clear rubric.
              </p>

              <div className="mt-4 sm:mt-6 space-y-2 text-sm text-neutral-700 dark:text-neutral-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Fair random draw of evaluators</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Live scorecard</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Leaderboard</span>
                </div>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-neutral-200 dark:border-white/[0.06]">
              <Link
                href="/ai-eval"
                data-tour="ai-eval-button"
                className="w-full py-3.5 sm:py-4 rounded-2xl bg-amber-500 text-white font-extrabold text-xs sm:text-sm hover:bg-amber-400 transition-all shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 group/btn"
              >
                <span>Start AI evaluation</span>
                <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
              </Link>
            </div>
          </motion.div>

          {/* WORLD 2: Complete Ledger */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            whileHover={{ scale: 1.02 }}
            className="group relative p-5 sm:p-8 rounded-3xl bg-white/90 dark:bg-neutral-900/80 border border-neutral-200 dark:border-white/[0.08] hover:border-orange-500/50 backdrop-blur-2xl transition-all duration-500 shadow-xl shadow-stone-900/5 dark:shadow-2xl flex flex-col justify-between overflow-hidden"
          >

            <div>
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-600 dark:text-orange-400 group-hover:bg-orange-600 group-hover:text-white transition-colors duration-300 shadow-lg shadow-orange-500/10 shrink-0">
                  <Layers className="w-5 h-5 sm:w-7 sm:h-7" />
                </div>
              </div>

              <h2 className="text-xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                Complete Ledger Suite
              </h2>
              <p className="mt-2 text-base text-neutral-700 dark:text-neutral-400 leading-relaxed font-sans">
                Track performance across quarters, compare teams and see who changed what.
              </p>

              <div className="mt-4 sm:mt-6 space-y-2 text-sm text-neutral-700 dark:text-neutral-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                  <span>8 weighted dimensions</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                  <span>Heatmaps and radar charts</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                  <span>Audit log and docs</span>
                </div>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-neutral-200 dark:border-white/[0.06]">
              <Link
                href="/complete-eval"
                data-tour="complete-eval-button"
                className="w-full py-3.5 sm:py-4 rounded-2xl bg-neutral-800 text-white hover:bg-neutral-700 border border-transparent dark:bg-neutral-800 dark:border-white/[0.1] dark:hover:bg-neutral-700 font-extrabold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 group/btn"
              >
                <span>Open the ledger</span>
                <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
              </Link>
            </div>
          </motion.div>

        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 text-center text-xs font-mono text-neutral-500 border-t border-neutral-200 dark:border-white/[0.04]">
        <span>© 2026 Wysbryx</span>
      </footer>
    </div>
  );
}
