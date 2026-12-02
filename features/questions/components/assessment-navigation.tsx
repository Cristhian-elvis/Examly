import type { AssessmentMode } from "../types";

interface AssessmentNavigationProps {
  mode: Exclude<AssessmentMode, "">;
  currentIndex: number;
  totalQuestions: number;
  validated: boolean;
  isSaving: boolean;
  onPrevious: () => void;
  onValidate: () => void;
  onNext: () => void;
  onFinish: () => void;
}

export function AssessmentNavigation({ mode, currentIndex, totalQuestions, validated, isSaving, onPrevious, onValidate, onNext, onFinish }: AssessmentNavigationProps) {
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const nextLabel = isLastQuestion ? mode === "exam" ? "Finish exam" : "Finish practice" : "Next →";
  return <footer className="assessment-navigation">
    <button className="navigation-secondary" disabled={currentIndex === 0 || isSaving} onClick={onPrevious}>← Previous</button>
    <div className="navigation-actions"><button className="navigation-finish" disabled={isSaving} onClick={onFinish}>{isSaving ? "Saving…" : `Finish ${mode}`}</button>{mode === "practice" && !validated && <button className="navigation-validate" disabled={isSaving} onClick={onValidate}>Validate</button>}{(mode === "exam" || validated) && <button className="navigation-next" disabled={isSaving} onClick={onNext}>{isSaving ? "Saving…" : nextLabel}</button>}</div>
  </footer>;
}
