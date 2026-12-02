import { isCorrectAnswer } from "../question-utils";
import type { AssessmentMode, Question } from "../types";

interface QuestionPaletteProps {
  questions: Question[];
  currentIndex: number;
  responses: Record<number, number[]>;
  validatedQuestions: Record<number, boolean>;
  visitedQuestions: Record<number, boolean>;
  mode: Exclude<AssessmentMode, "">;
  onQuestionSelect: (index: number) => void;
}

function paletteStatus(question: Question, index: number, currentIndex: number, responses: Record<number, number[]>, validatedQuestions: Record<number, boolean>, visitedQuestions: Record<number, boolean>, mode: Exclude<AssessmentMode, "">): string {
  if (index === currentIndex) return "palette-current";
  const response = responses[question.id] ?? [];
  if (mode === "practice" && validatedQuestions[question.id]) return isCorrectAnswer(question, response) ? "palette-correct" : "palette-incorrect";
  if (response.length) return "palette-answered";
  return visitedQuestions[question.id] ? "palette-skipped" : "";
}

export function QuestionPalette({ questions, currentIndex, responses, validatedQuestions, visitedQuestions, mode, onQuestionSelect }: QuestionPaletteProps) {
  return <aside className={`question-palette question-palette-${mode}`}>
    <h2><span aria-hidden="true">▦</span> Question palette</h2>
    <div className="palette-grid">{questions.map((question, index) => <button aria-label={`Go to question ${index + 1}`} className={`palette-item ${paletteStatus(question, index, currentIndex, responses, validatedQuestions, visitedQuestions, mode)}`} key={question.id} onClick={() => onQuestionSelect(index)}>{index + 1}</button>)}</div>
    <div className="palette-legend"><span><i className="legend-current" />Current</span><span><i className="legend-answered" />Answered</span><span><i className="legend-marked" />Marked</span>{mode === "practice" && <><span><i className="legend-correct" />Correct</span><span><i className="legend-incorrect" />Incorrect</span></>}<span><i className="legend-skipped" />Skipped</span></div>
  </aside>;
}
