"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AssessmentHeader } from "./assessment-header";
import { AssessmentNavigation } from "./assessment-navigation";
import { AssessmentQuestion } from "./assessment-question";
import { QuestionPalette } from "./question-palette";
import { isMultipleChoice } from "../question-utils";
import type { Certification, Exam, Question } from "../types";

interface AssessmentSessionProps { certificationId: string; examId: string; mode: "practice" | "exam"; }

export function AssessmentSession({ certificationId, examId, mode }: AssessmentSessionProps) {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Record<number, number[]>>({});
  const [validatedQuestions, setValidatedQuestions] = useState<Record<number, boolean>>({});
  const [visitedQuestions, setVisitedQuestions] = useState<Record<number, boolean>>({});
  const [score, setScore] = useState<number | null>(null);
  const [practiceComplete, setPracticeComplete] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSavingAttempt, setIsSavingAttempt] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/certifications").then((response) => response.json()).then((data: { certifications: Certification[] }) => setCertifications(data.certifications)).catch(() => setError("Unable to load assessment details."));
    void fetch(`/api/exams?certificationId=${certificationId}`).then((response) => response.json()).then((data: { exams: Exam[] }) => setExams(data.exams)).catch(() => setError("Unable to load assessment details."));
    void fetch(`/api/questions?examId=${examId}`).then((response) => response.json()).then((data: { questions: Question[] }) => {
      setQuestions(data.questions);
      setVisitedQuestions(data.questions[0] ? { [data.questions[0].id]: true } : {});
    }).catch(() => setError("Unable to load questions."));
  }, [certificationId, examId]);

  const question = questions[index];
  const selected = question ? responses[question.id] ?? [] : [];
  const validated = question ? Boolean(validatedQuestions[question.id]) : false;
  const isActive = Boolean(question) && score === null && !practiceComplete;

  useEffect(() => {
    if (!isActive) return;
    const interval = window.setInterval(() => setElapsedSeconds((current) => current + 1), 1000);
    return () => window.clearInterval(interval);
  }, [isActive]);

  const navigateToQuestion = (nextIndex: number): void => {
    const nextQuestion = questions[nextIndex];
    if (!nextQuestion) return;
    setIndex(nextIndex);
    setVisitedQuestions((current) => ({ ...current, [nextQuestion.id]: true }));
  };

  const selectAnswer = (answerId: number): void => {
    if (!question || validated || !isActive) return;
    setResponses((current) => {
      const currentSelection = current[question.id] ?? [];
      const nextSelection = isMultipleChoice(question) ? currentSelection.includes(answerId) ? currentSelection.filter((id) => id !== answerId) : [...currentSelection, answerId] : [answerId];
      return { ...current, [question.id]: nextSelection };
    });
  };

  const finishAssessment = async (): Promise<void> => {
    if (isSavingAttempt) return;
    setIsSavingAttempt(true);
    setError(null);
    try {
      const response = await fetch("/api/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ examId: Number(examId), mode, durationSeconds: elapsedSeconds, responses: questions.map((item) => ({ questionId: item.id, selectedAnswerIds: responses[item.id] ?? [] })) }) });
      const data = await response.json() as { attempt?: { scorePercent: number }; error?: string };
      if (!response.ok || !data.attempt) throw new Error(data.error ?? "Unable to save the attempt.");
      if (mode === "practice") setPracticeComplete(true); else setScore(data.attempt.scorePercent);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to save the attempt.");
    } finally { setIsSavingAttempt(false); }
  };

  if (error) return <p className="message error">{error}</p>;
  if (!question) return <p className="message">Loading assessment…</p>;
  return <>
    <AssessmentHeader certificationId={certificationId} certifications={certifications} examId={examId} elapsedSeconds={elapsedSeconds} exams={exams} mode={mode} questionIndex={index} totalQuestions={questions.length} onExit={() => router.push("/selection")} />
    {score !== null && <section className="result"><h2>Exam completed</h2><p>Your final score is <strong>{score}%</strong>.</p></section>}
    {practiceComplete && <section className="result"><h2>Practice completed</h2><p>You reviewed all {questions.length} questions.</p></section>}
    {isActive && <main className="assessment-layout"><AssessmentQuestion question={question} questionIndex={index} totalQuestions={questions.length} selected={selected} mode={mode} validated={validated} onAnswerSelect={selectAnswer} /><QuestionPalette currentIndex={index} mode={mode} questions={questions} responses={responses} validatedQuestions={validatedQuestions} visitedQuestions={visitedQuestions} onQuestionSelect={navigateToQuestion} /></main>}
    {isActive && <AssessmentNavigation currentIndex={index} isSaving={isSavingAttempt} mode={mode} totalQuestions={questions.length} validated={validated} onFinish={finishAssessment} onNext={() => index === questions.length - 1 ? finishAssessment() : navigateToQuestion(index + 1)} onPrevious={() => navigateToQuestion(index - 1)} onValidate={() => setValidatedQuestions((current) => ({ ...current, [question.id]: true }))} />}
  </>;
}
