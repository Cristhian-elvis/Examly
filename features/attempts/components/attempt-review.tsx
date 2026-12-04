import Link from "next/link";
import ReactMarkdown from "react-markdown";
import type { AttemptReview as AttemptReviewData } from "@/features/attempts/types";

interface AttemptReviewProps { review: AttemptReviewData; }
interface TopicResult { skill: string; correct: number; total: number; percent: number; }

function formatDate(value: string): string { return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
function formatDuration(totalSeconds: number): string { return `${Math.floor(totalSeconds / 60)}m ${(totalSeconds % 60).toString().padStart(2, "0")}s`; }
function performanceClass(percent: number): string { return percent >= 80 ? "strong" : percent >= 60 ? "steady" : "focus"; }

export function AttemptReview({ review }: AttemptReviewProps): React.JSX.Element {
  const { attempt, questions } = review;
  const answered = questions.filter((question) => question.selectedAnswerIds.length > 0).length;
  const skipped = questions.length - answered;
  const incorrect = answered - attempt.correctAnswers;
  const passed = attempt.scorePercent >= 70;
  const topicResults = Object.values(questions.reduce<Record<string, TopicResult>>((results, question) => {
    const current = results[question.skill] ?? { skill: question.skill, correct: 0, total: 0, percent: 0 };
    current.total += 1;
    if (question.isCorrect) current.correct += 1;
    current.percent = Math.round((current.correct / current.total) * 100);
    results[question.skill] = current;
    return results;
  }, {})).sort((left, right) => right.percent - left.percent || left.skill.localeCompare(right.skill));

  return <main className="review-page">
    <section className="assessment-report">
      <header className="report-heading"><div><Link className="review-back" href="/history">← Assessment history</Link><h1>Assessment Summary</h1><p>{formatDate(attempt.completedAt)} <span>•</span> {attempt.certificationCode}: {attempt.certificationName} <span>•</span> {attempt.mode === "exam" ? "Exam mode" : "Practice mode"}</p></div><div className="report-score"><strong>{attempt.scorePercent}%</strong><span className={passed ? "report-pass" : "report-focus"}>{passed ? "✓ Result: PASS" : "Focus areas"}</span></div></header>
      <div className="report-score-bar"><span>Score</span><strong>{attempt.scorePercent}%</strong></div>
      <div className="report-pills"><span>{attempt.mode === "exam" ? "Exam mode" : "Practice mode"}</span><span className={passed ? "positive" : "attention"}>{passed ? "✓ Result: PASS" : "Focus needed"}</span><span>Pass mark 70%</span><span>{answered} / {questions.length} answered</span><span>{attempt.correctAnswers} correct of {questions.length}</span></div>
      <div className="report-metrics"><div><span>Total questions</span><strong>{questions.length}</strong></div><div><span>Answered</span><strong>{answered}</strong></div><div><span>Time taken</span><strong>{formatDuration(attempt.durationSeconds)}</strong></div></div>
      <div className="report-outcomes"><div><span>Correct</span><strong className="outcome-correct">{attempt.correctAnswers}</strong></div><div><span>Incorrect</span><strong className="outcome-incorrect">{incorrect}</strong></div><div><span>Skipped</span><strong className="outcome-skipped">{skipped}</strong></div></div>
      <section className="focus-card"><header><span>✧</span><h2>Strengths &amp; Focus Areas</h2><p>Performance by certification topic in this attempt.</p></header><div className="focus-list">{topicResults.map((topic) => <div className="focus-item" key={topic.skill}><div><strong>{topic.skill}</strong><span>{topic.correct}/{topic.total} correct</span><b className={`focus-percent ${performanceClass(topic.percent)}`}>{topic.percent}%</b></div><i className={performanceClass(topic.percent)}><span style={{ width: `${topic.percent}%` }} /></i></div>)}</div></section>
      <div className="report-actions"><Link href="/selection">↻ Try again</Link><a href="#review-answers">☷ Review answers</a><Link className="primary" href="/history">⌂ History</Link></div>
    </section>
    <section className="review-list" id="review-answers" aria-label="Answered questions"><header className="review-list-heading"><div><span>▌</span><h2>Review the Answers</h2></div><p>{questions.length} questions</p></header>{questions.map((question, questionIndex) => {
      const isAnswered = question.selectedAnswerIds.length > 0;
      const status = !isAnswered ? "Not answered" : question.isCorrect ? "Correct" : "Incorrect";
      return <article className="review-question" key={question.id}><div className="review-question-meta"><span>Question {questionIndex + 1}</span><span className="skill">{question.skill}</span><strong className={`review-status review-status-${isAnswered ? (question.isCorrect ? "correct" : "incorrect") : "skipped"}`}>{status}</strong></div><div className="prompt markdown"><ReactMarkdown>{question.prompt}</ReactMarkdown></div><div className="review-answers">{question.answers.map((answer, answerIndex) => {
        const isSelected = question.selectedAnswerIds.includes(answer.id);
        const className = `review-answer${isSelected ? " review-answer-selected" : ""}${answer.isCorrect ? " review-answer-correct" : ""}${isSelected && !answer.isCorrect ? " review-answer-incorrect" : ""}`;
        const label = isSelected ? (answer.isCorrect ? "Your correct answer" : "Your answer") : answer.isCorrect ? "Correct answer" : null;
        return <div className={className} key={answer.id}><span className="option-label">{String.fromCharCode(65 + answerIndex)}.</span><span>{answer.text}</span>{label && <span className="review-answer-label">{label}</span>}</div>;
      })}</div><section className="review-explanation"><h2>Explanation</h2><div className="markdown"><ReactMarkdown>{question.explanation ?? "No explanation was provided for this question."}</ReactMarkdown></div></section></article>;
    })}</section>
  </main>;
}
