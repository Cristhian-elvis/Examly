"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AssessmentHeader } from "./assessment-header";
import { AssessmentNavigation } from "./assessment-navigation";
import { AssessmentQuestion } from "./assessment-question";
import { QuestionPalette } from "./question-palette";
import { isMultipleChoice } from "../question-utils";
import type { Certification, Exam, Question } from "../types";

interface AssessmentSessionProps { attemptId: string; certificationId: string; sourceId: string; mode: "practice" | "exam"; }

export function AssessmentSession({ attemptId: attemptIdParam, certificationId, sourceId, mode }: AssessmentSessionProps) {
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
  const [attemptId] = useState<number | null>(Number(attemptIdParam));
  const [error, setError] = useState<string | null>(null);
  const hasStartedAttempt = useRef(false);

  useEffect(() => {
    if (hasStartedAttempt.current) return;
    hasStartedAttempt.current = true;
    void fetch("/api/certifications").then((response) => response.json()).then((data: { certifications: Certification[] }) => setCertifications(data.certifications)).catch(() => setError("Unable to load assessment details."));
    try {
      const storedQuestions = sessionStorage.getItem(`attempt:${attemptIdParam}`);
      const attemptQuestions = storedQuestions ? JSON.parse(storedQuestions) as Question[] : null;
      if (!attemptQuestions?.length) throw new Error("This assessment session is no longer available. Please start it again.");
      setQuestions(attemptQuestions);
      setVisitedQuestions({ [attemptQuestions[0].id]: true });
      void fetch(`/api/questions/explanations?ids=${attemptQuestions.map((question) => question.id).join(",")}`)
        .then((response) => response.ok ? response.json() : null)
        .then((data: { explanations?: Record<string, string | null> } | null) => {
          if (!data?.explanations) return;
          setQuestions((current) => current.map((question) => ({
            ...question,
            explanation: data.explanations?.[String(question.id)] ?? question.explanation,
          })));
        });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load questions.");
    }
  }, [attemptIdParam]);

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
    if (isSavingAttempt || !attemptId) return;
    setIsSavingAttempt(true);
    setError(null);
    try {
      const response = await fetch("/api/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attemptId, durationSeconds: elapsedSeconds, responses: questions.map((item) => ({ questionId: item.id, selectedAnswerIds: responses[item.id] ?? [] })) }) });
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
    <AssessmentHeader certificationId={certificationId} certifications={certifications} examId={sourceId} elapsedSeconds={elapsedSeconds} exams={exams} mode={mode} questionIndex={index} totalQuestions={questions.length} onExit={() => router.push("/selection")} />
    {score !== null && <section className="result"><h2>Exam completed</h2><p>Your final score is <strong>{score}%</strong>.</p></section>}
    {practiceComplete && <section className="result"><h2>Practice completed</h2><p>You reviewed all {questions.length} questions.</p></section>}
    {isActive && <main className="assessment-layout"><AssessmentQuestion question={question} questionIndex={index} totalQuestions={questions.length} selected={selected} mode={mode} validated={validated} onAnswerSelect={selectAnswer} /><QuestionPalette currentIndex={index} mode={mode} questions={questions} responses={responses} validatedQuestions={validatedQuestions} visitedQuestions={visitedQuestions} onQuestionSelect={navigateToQuestion} /></main>}
    {isActive && <AssessmentNavigation currentIndex={index} isSaving={isSavingAttempt} mode={mode} totalQuestions={questions.length} validated={validated} onFinish={finishAssessment} onNext={() => index === questions.length - 1 ? finishAssessment() : navigateToQuestion(index + 1)} onPrevious={() => navigateToQuestion(index - 1)} onValidate={() => setValidatedQuestions((current) => ({ ...current, [question.id]: true }))} />}
  </>;
}
