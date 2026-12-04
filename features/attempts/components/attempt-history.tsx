"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AttemptHistoryItem } from "@/features/attempts/types";

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function AttemptHistory(): React.JSX.Element {
  const [attempts, setAttempts] = useState<AttemptHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/attempts")
      .then(async (response) => {
        if (!response.ok) throw new Error();
        return response.json() as Promise<{ attempts: AttemptHistoryItem[] }>;
      })
      .then((data) => setAttempts(data.attempts))
      .catch(() => setError("Unable to load your assessment history."));
  }, []);

  return <main className="history-page">
    <header className="history-header">
      <div><span className="setup-step">Your progress</span><h1>Assessment history</h1><p>Completed practice and exam attempts saved on this device.</p></div>
      <Link className="history-start" href="/selection">Start an assessment</Link>
    </header>
    {error && <p className="message error">{error}</p>}
    {!error && !attempts.length && <section className="history-empty"><h2>No attempts yet</h2><p>Complete an assessment to see its score and details here.</p><Link href="/selection">Choose an assessment</Link></section>}
    {!!attempts.length && <section className="history-list" aria-label="Assessment history">
      {attempts.map((attempt) => <article className="history-item" key={attempt.id}>
        <div className="history-score"><strong>{attempt.scorePercent}%</strong><span>{attempt.correctAnswers}/{attempt.totalQuestions} correct</span></div>
        <div className="history-details"><span className="history-mode">{attempt.mode}</span><h2>{attempt.examTitle}</h2><p>{attempt.certificationCode} · {attempt.certificationName}</p></div>
        <div className="history-meta"><time dateTime={attempt.completedAt}>{formatDate(attempt.completedAt)}</time><span>{formatDuration(attempt.durationSeconds)}</span><Link className="history-review" href={`/history/${attempt.id}`}>Review answers</Link></div>
      </article>)}
    </section>}
  </main>;
}
