"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircleQuestion, Send, Loader2 } from "lucide-react";
import type { CurrentWeather, ForecastBundle } from "@/types/weather";
import { Button } from "@/components/ui/button";

interface AskOutdoorScoreProps {
  current: CurrentWeather;
  forecast: ForecastBundle;
  enabled: boolean;
}

const SUGGESTIONS = [
  "Should I go for a run at 5pm?",
  "Is it a good day for cricket?",
  "When's the best time to cycle today?",
];

export function AskOutdoorScore({ current, forecast, enabled }: AskOutdoorScoreProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function ask(q: string) {
    if (!q.trim() || isLoading) return;
    setIsLoading(true);
    setError(null);
    setAnswer(null);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, current, forecast }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      setAnswer(data.answer);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    ask(question);
  }

  if (!enabled) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--background-elevated)]/60 p-6">
        <div className="flex items-center gap-2.5">
          <MessageCircleQuestion className="h-4.5 w-4.5 text-[var(--muted)]" strokeWidth={1.7} />
          <h3 className="text-base font-semibold">Ask OutdoorScore</h3>
        </div>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Add <code className="rounded bg-[var(--border)]/50 px-1 py-0.5 text-xs">MISTRAL_API_KEY</code>{" "}
          to <code className="rounded bg-[var(--border)]/50 px-1 py-0.5 text-xs">.env.local</code> to ask
          things like &quot;should I go for a run at 5pm?&quot; and get an answer grounded in today&apos;s data.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[var(--border)] bg-[var(--background-elevated)] p-6">
      <div className="flex items-center gap-2.5">
        <MessageCircleQuestion className="h-4.5 w-4.5" strokeWidth={1.7} />
        <h3 className="text-base font-semibold">Ask OutdoorScore</h3>
      </div>
      <p className="mt-0.5 text-sm text-[var(--muted)]">
        Ask anything about today&apos;s conditions — answered from the live data above.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Should I go for a run at 5pm?"
          maxLength={300}
          className="flex-1 rounded-full border border-[var(--border)] bg-[var(--background)] px-4 py-2.5 text-sm outline-none placeholder:text-[var(--muted)] focus:ring-2 focus:ring-[var(--accent-cool)]"
        />
        <Button type="submit" size="icon" disabled={isLoading || !question.trim()}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => {
              setQuestion(s);
              ask(s);
            }}
            disabled={isLoading}
            className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--muted)] hover:bg-[var(--border)]/40 hover:text-[var(--foreground)] disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {answer && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 rounded-2xl bg-[var(--background)] p-4 text-[15px] leading-relaxed"
          >
            {answer}
          </motion.div>
        )}
        {error && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-3 text-sm text-[var(--accent-danger)]"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
