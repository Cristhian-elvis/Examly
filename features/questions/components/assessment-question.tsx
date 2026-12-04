import ReactMarkdown from "react-markdown";
import { answerClass, answerFeedbackLabel, isMultipleChoice, optionLabels } from "../question-utils";
import type { AssessmentMode, Question } from "../types";

interface AssessmentQuestionProps {
  question: Question;
  questionIndex: number;
  totalQuestions: number;
  selected: number[];
  mode: Exclude<AssessmentMode, "">;
  validated: boolean;
  onAnswerSelect: (answerId: number) => void;
}

export function AssessmentQuestion({ question, questionIndex, totalQuestions, selected, mode, validated, onAnswerSelect }: AssessmentQuestionProps) {
  const multipleChoice = isMultipleChoice(question);
  return <article className="assessment-question">
    <div className="question-meta"><span>Question {questionIndex + 1} of {totalQuestions}</span><span className="skill">{question.skill}</span></div>
    <div className="prompt markdown"><ReactMarkdown>{question.prompt}</ReactMarkdown></div>
    <div className="answers">{question.answers.map((answer, answerIndex) => {
      const feedbackLabel = answerFeedbackLabel(answer, selected, mode, validated);
      const isSelected = selected.includes(answer.id);
      const controlClass = multipleChoice ? "checkbox" : "radio";
      return <button aria-pressed={isSelected} className={answerClass(answer, selected, mode, validated)} disabled={validated} key={answer.id} onClick={() => onAnswerSelect(answer.id)}>
        <span className={`${controlClass}${isSelected ? ` ${controlClass}-selected` : ""}`} aria-hidden="true">{multipleChoice && isSelected ? "✓" : ""}</span><span className="answer-text"><span className="option-label">{optionLabels[answerIndex] ?? ""}.</span><span className="option-content">{answer.text}</span></span>{feedbackLabel && <span className="answer-feedback">{feedbackLabel}</span>}
      </button>;
    })}</div>
    {mode === "practice" && validated && question.explanation && <section className="explanation markdown"><h2>Explanation</h2><ReactMarkdown>{question.explanation}</ReactMarkdown></section>}
  </article>;
}
