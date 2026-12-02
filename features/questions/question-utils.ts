import type { Answer, Question } from "./types";

export const optionLabels = ["A", "B", "C", "D", "E", "F"];

export function isCorrectAnswer(question: Question, selected: number[]): boolean {
  const correctAnswers = question.answers.filter((answer) => answer.isCorrect).map((answer) => answer.id);
  return correctAnswers.length === selected.length && correctAnswers.every((id) => selected.includes(id));
}

export function isMultipleChoice(question: Question): boolean {
  return question.type === "multiple_choice";
}

export function answerClass(answer: Answer, selected: number[], mode: "practice" | "exam", validated: boolean): string {
  const isSelected = selected.includes(answer.id);
  if (mode === "practice" && validated) {
    if (answer.isCorrect) return "answer selectable answer-correct";
    if (isSelected) return "answer selectable answer-incorrect";
  }
  return isSelected ? "answer selectable answer-selected" : "answer selectable";
}

export function answerFeedbackLabel(answer: Answer, selected: number[], mode: "practice" | "exam", validated: boolean): string | null {
  if (mode !== "practice" || !validated) return null;
  if (selected.includes(answer.id) && answer.isCorrect) return "Your answer · Correct";
  if (selected.includes(answer.id)) return "Your answer";
  return answer.isCorrect ? "Correct answer" : null;
}
