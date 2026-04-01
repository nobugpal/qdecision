"use client";

import { CalendarClock, FolderClock, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { AppHeader } from "@/components/common/app-header";
import { LoadingPulse } from "@/components/common/loading-pulse";
import { SectionTitle } from "@/components/common/section-title";
import { fetchJson } from "@/lib/http";
import { listReviewReminders } from "@/lib/review-reminders";
import type { HistoryResponse } from "@/types/api";
import type { DecisionSession } from "@/types/decision";

function buildSummary(session: DecisionSession) {
  return session.fullReport?.headlineInsight || session.quickCard?.quickTilt || session.classification?.summary || "还没有生成完整建议。";
}

export function HistoryExperience() {
  const [sessions, setSessions] = useState<DecisionSession[]>([]);
  const [reminderMap, setReminderMap] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const reminders = Object.fromEntries(listReviewReminders().map((item) => [item.sessionId, item.reviewAt]));
    setReminderMap(reminders);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const payload = await fetchJson<HistoryResponse>("/api/decision/history", {
          cache: "no-store"
        });

        if (!cancelled) {
          setSessions(payload.sessions);
        }
      } catch (nextError) {
        if (!cancelled) {
          setError(nextError instanceof Error ? nextError.message : "历史加载失败");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="min-h-screen bg-hero-glow px-4 py-6 md:px-6 lg:px-10">
      <div className="mx-auto max-w-[1480px] animate-float-in">
        <AppHeader />

        <SectionTitle
          eyebrow="History"
          title="过去的决策推演记录"
          description="这里主要用于回看结果，或者在你想重新比较条件时，回到追问页再推一轮。"
          icon={<FolderClock className="h-5 w-5" />}
        />

        {isLoading ? (
          <div className="mt-8 grid gap-4">
            <LoadingPulse className="skeleton-wave h-[180px]" />
            <LoadingPulse className="skeleton-wave h-[180px]" />
            <LoadingPulse className="skeleton-wave h-[180px]" />
          </div>
        ) : error ? (
          <section className="panel mt-8 p-6 text-sm leading-7 text-ember">{error}</section>
        ) : sessions.length === 0 ? (
          <section className="panel mt-8 p-8">
            <h2 className="text-2xl font-semibold text-ink">还没有历史记录</h2>
            <p className="mt-3 text-sm leading-7 text-ink/72">先做一次完整推演，历史页才会开始积累。</p>
            <Link href="/" className="button-primary mt-5 inline-flex">
              现在开始
            </Link>
          </section>
        ) : (
          <div className="mt-8 grid gap-4">
            {sessions.map((session) => (
              <article key={session.id} className="panel p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="max-w-4xl">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="eyebrow">{session.status.replace("_", " ")}</div>
                      {reminderMap[session.id] ? (
                        <div className="inline-flex rounded-full bg-[#fff3e2] px-3 py-1 text-xs font-semibold text-[#9b5a15]">
                          待复盘 {new Date(reminderMap[session.id]).toLocaleDateString("zh-CN")}
                        </div>
                      ) : null}
                    </div>
                    <h2 className="mt-4 text-2xl font-semibold leading-tight text-ink">{session.rawText}</h2>
                    <p className="mt-4 text-sm leading-7 text-ink/72">{buildSummary(session)}</p>

                    <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-ink/58">
                      <span className="inline-flex items-center gap-2">
                        <CalendarClock className="h-4 w-4" />
                        {new Date(session.updatedAt).toLocaleString("zh-CN")}
                      </span>
                      <span>语气: {session.preferredTone ?? "智能默认"}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Link href={`/result/${session.id}`} className="button-primary">
                      查看结果
                    </Link>
                    <Link href={`/analyze?sessionId=${session.id}&mode=retry`} className="button-secondary">
                      <RotateCcw className="mr-2 h-4 w-4" />
                      改条件重算
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
